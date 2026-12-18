package com.frieb.wasticker.media

import android.content.Context
import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import android.net.Uri
import android.os.Build
import androidx.annotation.RequiresApi
import com.frieb.wasticker.packs.StickerSoundRules
import java.io.File
import java.nio.ByteOrder

/**
 * Reads the sound of a video, recording or audio file into mono samples at [SoundMath.RATE],
 * and writes samples as a WhatsApp sticker sound: Ogg Opus from Android 10, else AAC in .m4a.
 */
object SoundCodec {
  private const val TIMEOUT_US = 10_000L

  /** Longest source read (a recording may be 60 s; a little room for longer files). */
  const val MAX_SOURCE_MS = 70_000L

  /** A finished sound file and what it holds. */
  data class Encoded(
    val bytes: ByteArray,
    val extension: String,
    val durationMs: Long,
  )

  /** Mono samples of the first audio track in [uri], or null when it has no sound. */
  fun decode(
    context: Context,
    uri: Uri,
    maxMs: Long = MAX_SOURCE_MS,
  ): FloatArray? {
    val extractor = MediaExtractor()
    try {
      extractor.setDataSource(context, uri, null)
      val track =
        (0 until extractor.trackCount).firstOrNull {
          extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true
        } ?: return null
      extractor.selectTrack(track)
      val format = extractor.getTrackFormat(track)
      return decodeTrack(extractor, format, maxMs * 1000)
    } finally {
      extractor.release()
    }
  }

  private fun decodeTrack(
    extractor: MediaExtractor,
    format: MediaFormat,
    limitUs: Long,
  ): FloatArray {
    val codec = MediaCodec.createDecoderByType(format.getString(MediaFormat.KEY_MIME)!!)
    var rate = format.getInteger(MediaFormat.KEY_SAMPLE_RATE)
    var channels = format.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
    var isFloat = false
    val chunks = ArrayList<FloatArray>()
    var chunkRate = rate
    val parts = ArrayList<FloatArray>()
    try {
      codec.configure(format, null, null, 0)
      codec.start()
      val info = MediaCodec.BufferInfo()
      var inputDone = false
      var outputDone = false
      while (!outputDone) {
        if (!inputDone) {
          val i = codec.dequeueInputBuffer(TIMEOUT_US)
          if (i >= 0) {
            val buf = codec.getInputBuffer(i)!!
            val n = extractor.readSampleData(buf, 0)
            if (n < 0 || extractor.sampleTime > limitUs) {
              codec.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
              inputDone = true
            } else {
              codec.queueInputBuffer(i, 0, n, extractor.sampleTime, 0)
              extractor.advance()
            }
          }
        }
        val o = codec.dequeueOutputBuffer(info, TIMEOUT_US)
        if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
          val f = codec.outputFormat
          rate = f.getInteger(MediaFormat.KEY_SAMPLE_RATE)
          channels = f.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
          isFloat = Build.VERSION.SDK_INT >= Build.VERSION_CODES.N &&
            f.containsKey(MediaFormat.KEY_PCM_ENCODING) &&
            f.getInteger(MediaFormat.KEY_PCM_ENCODING) == AudioFormat.ENCODING_PCM_FLOAT
        } else if (o >= 0) {
          val buf = codec.getOutputBuffer(o)!!
          buf.position(info.offset)
          buf.limit(info.offset + info.size)
          buf.order(ByteOrder.LITTLE_ENDIAN)
          val mono =
            if (isFloat) {
              val fb = buf.asFloatBuffer()
              val raw = FloatArray(fb.remaining()).also { fb.get(it) }
              val frames = raw.size / channels
              FloatArray(frames) { f ->
                (0 until channels).sumOf { c -> raw[f * channels + c].toDouble() }.toFloat() /
                  channels
              }
            } else {
              val sb = buf.asShortBuffer()
              SoundMath.toMono(ShortArray(sb.remaining()).also { sb.get(it) }, channels)
            }
          codec.releaseOutputBuffer(o, false)
          if (rate != chunkRate && chunks.isNotEmpty()) {
            parts.add(SoundMath.resample(join(chunks), chunkRate, SoundMath.RATE))
            chunks.clear()
          }
          chunkRate = rate
          if (mono.isNotEmpty()) chunks.add(mono)
          if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) outputDone = true
        }
      }
    } finally {
      runCatching { codec.stop() }
      codec.release()
    }
    if (chunks.isNotEmpty()) parts.add(SoundMath.resample(join(chunks), chunkRate, SoundMath.RATE))
    return join(parts)
  }

  private fun join(chunks: List<FloatArray>): FloatArray {
    val out = FloatArray(chunks.sumOf { it.size })
    var at = 0
    for (c in chunks) {
      c.copyInto(out, at)
      at += c.size
    }
    return out
  }

  /**
   * [samples] as a sticker sound that passes [StickerSoundRules]: tries lower bitrates until it
   * fits. Throws IllegalStateException when even the lowest is refused.
   */
  fun encodeForSticker(
    samples: FloatArray,
    workDir: File,
  ): Encoded {
    val durationMs = SoundMath.durationMs(samples.size, SoundMath.RATE)
    val pcm = SoundMath.toPcm16(samples)
    var lastReason = "Unbekannt"
    var tryOpus = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
    for (bitrate in SoundMath.bitratesFor(durationMs, StickerSoundRules.MAX_BYTES)) {
      if (tryOpus) {
        val opus = runCatching { encodeOpus(pcm, bitrate, workDir) }.getOrNull()
        if (opus != null) {
          when (val check = StickerSoundRules.check("probe.opus", opus.bytes)) {
            is StickerSoundRules.Check.Ok -> return opus.copy(durationMs = check.durationMs)
            is StickerSoundRules.Check.Bad -> {
              lastReason = check.reason
              if (check.reason != StickerSoundRules.OPUS_TIMESTAMP_GAP) continue
            }
          }
        }
        tryOpus = false
      }
      val encoded = encodeAac(pcm, bitrate, workDir)
      when (val check = StickerSoundRules.check("probe.m4a", encoded.bytes)) {
        is StickerSoundRules.Check.Ok -> return encoded.copy(durationMs = check.durationMs)
        is StickerSoundRules.Check.Bad -> lastReason = check.reason
      }
    }
    throw IllegalStateException("Ton passt nicht zu WhatsApp: $lastReason")
  }

  @RequiresApi(Build.VERSION_CODES.Q)
  private fun encodeOpus(
    pcm: ShortArray,
    bitrate: Int,
    workDir: File,
  ): Encoded {
    val format = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_OPUS, SoundMath.RATE, 1)
    format.setInteger(MediaFormat.KEY_BIT_RATE, bitrate)
    val bytes = encode(pcm, format, workDir, "opus", MediaMuxer.OutputFormat.MUXER_OUTPUT_OGG)
    return Encoded(bytes, "opus", SoundMath.durationMs(pcm.size, SoundMath.RATE))
  }

  /** AAC-LC for the normal MP4 export, not constrained by WhatsApp's Opus preference. */
  fun encodeAacForShare(samples: FloatArray, workDir: File): ByteArray =
    encodeAac(SoundMath.toPcm16(samples), 96_000, workDir).bytes

  private fun encodeAac(
    pcm: ShortArray,
    bitrate: Int,
    workDir: File,
  ): Encoded {
    val format = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, SoundMath.RATE, 1)
    format.setInteger(MediaFormat.KEY_BIT_RATE, maxOf(bitrate, 24_000))
    format.setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC)
    val bytes = encode(pcm, format, workDir, "m4a", MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
    return Encoded(SoundMath.stripEditLists(bytes), "m4a", SoundMath.durationMs(pcm.size, SoundMath.RATE))
  }

  private fun encode(
    pcm: ShortArray,
    format: MediaFormat,
    workDir: File,
    extension: String,
    muxerFormat: Int,
  ): ByteArray {
    workDir.mkdirs()
    val out = File.createTempFile("enc_", ".$extension", workDir)
    val codec = MediaCodec.createEncoderByType(format.getString(MediaFormat.KEY_MIME)!!)
    var muxer: MediaMuxer? = null
    try {
      codec.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
      codec.start()
      muxer = MediaMuxer(out.path, muxerFormat)
      var track = -1
      var started = false
      var at = 0
      val info = MediaCodec.BufferInfo()
      var inputDone = false
      var outputDone = false
      while (!outputDone) {
        if (!inputDone) {
          val i = codec.dequeueInputBuffer(TIMEOUT_US)
          if (i >= 0) {
            val buf = codec.getInputBuffer(i)!!
            buf.clear()
            buf.order(ByteOrder.LITTLE_ENDIAN)
            val n = minOf(buf.capacity() / 2, pcm.size - at)
            val timeUs = at.toLong() * 1_000_000 / SoundMath.RATE
            if (n <= 0) {
              codec.queueInputBuffer(i, 0, 0, timeUs, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
              inputDone = true
            } else {
              buf.asShortBuffer().put(pcm, at, n)
              codec.queueInputBuffer(i, 0, n * 2, timeUs, 0)
              at += n
            }
          }
        }
        val o = codec.dequeueOutputBuffer(info, TIMEOUT_US)
        if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
          track = muxer.addTrack(codec.outputFormat)
          muxer.start()
          started = true
        } else if (o >= 0) {
          val buf = codec.getOutputBuffer(o)!!
          val config = info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG != 0
          if (started && !config && info.size > 0) {
            buf.position(info.offset)
            buf.limit(info.offset + info.size)
            muxer.writeSampleData(track, buf, info)
          }
          codec.releaseOutputBuffer(o, false)
          if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) outputDone = true
        }
      }
      if (started) muxer.stop()
      muxer.release()
      muxer = null
      return out.readBytes()
    } finally {
      runCatching { muxer?.release() }
      runCatching { codec.stop() }
      codec.release()
      out.delete()
    }
  }
}
