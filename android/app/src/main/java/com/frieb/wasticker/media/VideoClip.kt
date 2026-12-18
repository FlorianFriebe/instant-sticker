package com.frieb.wasticker.media

import android.annotation.SuppressLint
import android.content.Context
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import android.net.Uri
import java.io.File
import java.io.IOException
import java.nio.ByteBuffer

/**
 * Copies only a time range of a video's picture and original audio tracks into a new MP4,
 * without re-encoding. Used so a "Wieder bearbeiten" project keeps the trimmed
 * part instead of the whole video. The clip starts at the key frame before [fromMs], so its times
 * are shifted by [Clip.offsetMs].
 */
internal object VideoClip {
  class Clip(val offsetMs: Long, val durationMs: Long)

  private const val DEFAULT_SAMPLE_BYTES = 4 * 1024 * 1024

  @SuppressLint("WrongConstant")
  fun cut(context: Context, uri: Uri, fromMs: Long, toMs: Long, out: File): Clip {
    val extractor = MediaExtractor()
    var muxer: MediaMuxer? = null
    var started = false
    try {
      extractor.setDataSource(context, uri, null)
      val track = (0 until extractor.trackCount).firstOrNull {
        extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("video/") == true
      } ?: throw IOException("Video ohne Bildspur.")
      val format = extractor.getTrackFormat(track)
      extractor.selectTrack(track)
      val mux = MediaMuxer(out.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
      muxer = mux
      if (format.containsKey(
          MediaFormat.KEY_ROTATION
        )
      ) {
        mux.setOrientationHint(format.getInteger(MediaFormat.KEY_ROTATION))
      }
      val target = mux.addTrack(format)
      val audio = (0 until extractor.trackCount).firstOrNull {
        extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true
      }
      val audioFormat = audio?.let(extractor::getTrackFormat)
      val audioTarget = audioFormat?.let(mux::addTrack)
      mux.start()
      started = true
      extractor.seekTo(fromMs.coerceAtLeast(0) * 1000, MediaExtractor.SEEK_TO_PREVIOUS_SYNC)
      val firstUs = extractor.sampleTime.takeIf { it >= 0 } ?: throw IOException("Video ist leer.")
      val size = listOfNotNull(format, audioFormat).maxOf {
        if (it.containsKey(MediaFormat.KEY_MAX_INPUT_SIZE)) {
          it.getInteger(MediaFormat.KEY_MAX_INPUT_SIZE).coerceAtLeast(DEFAULT_SAMPLE_BYTES)
        } else {
          DEFAULT_SAMPLE_BYTES
        }
      }
      val buffer = ByteBuffer.allocate(size)
      val info = MediaCodec.BufferInfo()
      val endUs = toMs * 1000
      var lastUs = 0L
      var written = 0
      while (true) {
        val time = extractor.sampleTime
        if (time < 0 || time > endUs) break
        val read = extractor.readSampleData(buffer, 0)
        if (read < 0) break
        // Leading pictures that point before the key frame cannot be shown; leave them out.
        if (time >= firstUs) {
          val key = extractor.sampleFlags and MediaExtractor.SAMPLE_FLAG_SYNC != 0
          info.set(0, read, time - firstUs, if (key) MediaCodec.BUFFER_FLAG_KEY_FRAME else 0)
          mux.writeSampleData(target, buffer, info)
          lastUs = maxOf(lastUs, time - firstUs)
          written++
        }
        if (!extractor.advance()) break
      }
      if (written == 0) throw IOException("Ausschnitt ist leer.")
      if (audio != null && audioTarget != null) {
        extractor.unselectTrack(track)
        extractor.selectTrack(audio)
        extractor.seekTo(firstUs, MediaExtractor.SEEK_TO_PREVIOUS_SYNC)
        var audioWritten = 0
        while (true) {
          val time = extractor.sampleTime
          if (time < 0 || time > endUs) break
          val read = extractor.readSampleData(buffer, 0)
          if (read < 0) break
          if (time >= firstUs) {
            info.set(0, read, time - firstUs, 0)
            mux.writeSampleData(audioTarget, buffer, info)
            audioWritten++
          }
          if (!extractor.advance()) break
        }
        if (audioWritten == 0) throw IOException("Ausschnitt ohne Tonspur.")
      }
      return Clip(firstUs / 1000, lastUs / 1000 + 1)
    } catch (e: Exception) {
      out.delete()
      throw e
    } finally {
      try {
        if (started) muxer?.stop()
      } catch (_: Exception) {
        out.delete()
      }
      muxer?.release()
      extractor.release()
    }
  }
}
