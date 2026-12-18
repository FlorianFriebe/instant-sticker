package com.frieb.wasticker.packs

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Rect
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import android.net.Uri
import com.frieb.wasticker.media.SoundCodec
import com.frieb.wasticker.render.WebpAnimMuxer
import java.io.File
import java.nio.ByteBuffer
import kotlin.math.max

/** Turns a sticker and its validated sound into a normal 512×512 H.264/AAC video. */
internal object StickerVideoShare {
  private const val EDGE = 512
  private const val FPS = 30
  private const val TIMEOUT_US = 10_000L
  private const val STALL_LIMIT = 500

  fun export(context: Context, sticker: File, sound: File, durationMs: Long, background: Int, out: File) {
    val decoded = WebpAnimMuxer.decodeAnimatedWebpFrames(sticker.readBytes())
    val frames = if (decoded.isNotEmpty()) {
      decoded.map { it.bitmap to max(1, it.durationMs) }
    } else {
      val bitmap = BitmapFactory.decodeFile(sticker.path) ?: error("Sticker konnte nicht gelesen werden.")
      listOf(bitmap to 1000)
    }
    val audio = File.createTempFile("share_audio_", ".m4a", out.parentFile)
    try {
      val samples = SoundCodec.decode(context, Uri.fromFile(sound)) ?: error("Ton konnte nicht gelesen werden.")
      require(samples.isNotEmpty()) { "Ton konnte nicht gelesen werden." }
      audio.writeBytes(SoundCodec.encodeAacForShare(samples, out.parentFile!!))
      val durations = frames.map { it.second }
      val length = max(durations.sum().toLong(), durationMs)
      mux(frames.map { it.first }, durations, length, background, audio, out)
    } finally {
      audio.delete()
      frames.forEach { if (!it.first.isRecycled) it.first.recycle() }
    }
  }

  private fun mux(
    frames: List<Bitmap>,
    durations: List<Int>,
    length: Long,
    background: Int,
    audio: File,
    out: File,
  ) {
    val extractor = MediaExtractor()
    val codec = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_VIDEO_AVC)
    var muxer: MediaMuxer? = null
    var started = false
    val composed = Bitmap.createBitmap(EDGE, EDGE, Bitmap.Config.ARGB_8888)
    try {
      extractor.setDataSource(audio.path)
      val audioIndex = (0 until extractor.trackCount).first { index ->
        extractor.getTrackFormat(index).getString(MediaFormat.KEY_MIME) == MediaFormat.MIMETYPE_AUDIO_AAC
      }
      extractor.selectTrack(audioIndex)
      val format = MediaFormat.createVideoFormat(MediaFormat.MIMETYPE_VIDEO_AVC, EDGE, EDGE).apply {
        setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible)
        setInteger(MediaFormat.KEY_BIT_RATE, 2_500_000)
        setInteger(MediaFormat.KEY_FRAME_RATE, FPS)
        setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1)
      }
      codec.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
      codec.start()
      val writer = MediaMuxer(out.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
      muxer = writer
      val audioFormat = extractor.getTrackFormat(audioIndex)
      val audioDurationUs = if (audioFormat.containsKey(MediaFormat.KEY_DURATION)) {
        audioFormat.getLong(MediaFormat.KEY_DURATION)
      } else {
        0L
      }
      val endUs = max(length * 1000L, audioDurationUs)
      val audioTrack = writer.addTrack(audioFormat)
      val info = MediaCodec.BufferInfo()
      val pixels = IntArray(EDGE * EDGE)
      val yuv = YuvFrame()
      val canvas = Canvas(composed)
      val bounds = Rect(0, 0, EDGE, EDGE)
      var frame = 0L
      var cached = -1
      var inputDone = false
      var outputDone = false
      var videoTrack = -1
      var stalls = 0
      while (!outputDone) {
        var progress = false
        if (!inputDone) {
          val index = codec.dequeueInputBuffer(TIMEOUT_US)
          if (index >= 0) {
            val timeUs = frame * 1_000_000L / FPS
            if (timeUs >= endUs) {
              codec.queueInputBuffer(index, 0, 0, endUs, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
              inputDone = true
            } else {
              val source = frameAt(durations, timeUs / 1000L)
              if (source != cached) {
                canvas.drawColor(background)
                canvas.drawBitmap(frames[source], null, bounds, null)
                composed.getPixels(pixels, 0, EDGE, 0, 0, EDGE, EDGE)
                yuv.convert(pixels)
                cached = source
              }
              val image = codec.getInputImage(index) ?: error("Video-Encoder unterstützt keine YUV-Eingabe.")
              yuv.write(image)
              codec.queueInputBuffer(index, 0, EDGE * EDGE * 3 / 2, timeUs, 0)
              frame++
            }
            progress = true
          }
        }
        val index = codec.dequeueOutputBuffer(info, TIMEOUT_US)
        if (index == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
          videoTrack = writer.addTrack(codec.outputFormat)
          writer.start()
          started = true
          progress = true
        } else if (index >= 0) {
          if (info.size > 0 && info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0) {
            check(started)
            val buffer = codec.getOutputBuffer(index)!!
            buffer.position(info.offset)
            buffer.limit(info.offset + info.size)
            writer.writeSampleData(videoTrack, buffer, info)
          }
          outputDone = info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0
          codec.releaseOutputBuffer(index, false)
          progress = true
        }
        stalls = if (progress) 0 else stalls + 1
        check(stalls < STALL_LIMIT) { "Video-Encoder antwortet nicht." }
      }
      check(started)
      val audioBuffer = ByteBuffer.allocate(256 * 1024)
      while (true) {
        audioBuffer.clear()
        val size = extractor.readSampleData(audioBuffer, 0)
        if (size < 0) break
        info.set(0, size, extractor.sampleTime, extractor.sampleFlags)
        writer.writeSampleData(audioTrack, audioBuffer, info)
        extractor.advance()
      }
      writer.stop()
      started = false
    } finally {
      composed.recycle()
      if (started) runCatching { muxer?.stop() }
      runCatching { muxer?.release() }
      runCatching { codec.stop() }
      codec.release()
      extractor.release()
    }
  }

  /** Source frame at an elapsed time, repeating the picture loop as necessary. */
  internal fun frameAt(durations: List<Int>, timeMs: Long): Int {
    var remaining = timeMs % durations.sum()
    for ((index, duration) in durations.withIndex()) {
      if (remaining < duration) return index
      remaining -= duration
    }
    return durations.lastIndex
  }

  /** Converts only when the picture changes, then copies into the actual codec plane strides. */
  private class YuvFrame {
    private val y = ByteArray(EDGE * EDGE)
    private val u = ByteArray(EDGE * EDGE / 4)
    private val v = ByteArray(EDGE * EDGE / 4)

    fun convert(pixels: IntArray) {
      for (row in 0 until EDGE) {
        for (col in 0 until EDGE) {
          val p = pixels[row * EDGE + col]
          val r = Color.red(p)
          val g = Color.green(p)
          val b = Color.blue(p)
          val luma = ((66 * r + 129 * g + 25 * b + 128) shr 8) + 16
          y[row * EDGE + col] = luma.coerceIn(0, 255).toByte()
          if (row % 2 == 0 && col % 2 == 0) {
            var rs = 0
            var gs = 0
            var bs = 0
            for (dy in 0..1) {
              for (dx in 0..1) {
                val c = pixels[(row + dy) * EDGE + col + dx]
                rs += Color.red(c)
                gs += Color.green(c)
                bs += Color.blue(c)
              }
            }
            val cb = ((-38 * rs / 4 - 74 * gs / 4 + 112 * bs / 4 + 128) shr 8) + 128
            val cr = ((112 * rs / 4 - 94 * gs / 4 - 18 * bs / 4 + 128) shr 8) + 128
            val pos = row / 2 * (EDGE / 2) + col / 2
            u[pos] = cb.coerceIn(0, 255).toByte()
            v[pos] = cr.coerceIn(0, 255).toByte()
          }
        }
      }
    }

    fun write(image: android.media.Image) {
      val planes = image.planes
      copyPlane(y, EDGE, planes[0])
      copyPlane(u, EDGE / 2, planes[1])
      copyPlane(v, EDGE / 2, planes[2])
    }

    private fun copyPlane(data: ByteArray, edge: Int, plane: android.media.Image.Plane) {
      val buffer = plane.buffer
      val offset = buffer.position()
      for (row in 0 until edge) {
        val start = offset + row * plane.rowStride
        if (plane.pixelStride == 1) {
          buffer.position(start)
          buffer.put(data, row * edge, edge)
        } else {
          for (col in 0 until edge) {
            buffer.put(start + col * plane.pixelStride, data[row * edge + col])
          }
        }
      }
    }
  }
}
