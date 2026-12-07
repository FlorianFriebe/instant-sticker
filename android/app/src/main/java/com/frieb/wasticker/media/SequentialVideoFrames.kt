package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Matrix
import android.media.Image
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaExtractor
import android.media.MediaFormat
import android.net.Uri

/**
 * Reads the frames of a video clip in one pass through the decoder ("am Stück"), instead of
 * seeking to every single frame the way MediaMetadataRetriever does. Much faster for screen
 * recordings; [MediaFrames.extractVideoFrames] falls back to the old way when this fails.
 */
internal object SequentialVideoFrames {

  private const val DEQUEUE_TIMEOUT_US = 10_000L

  /** The decoder gave nothing for this many rounds in a row: give up (fallback takes over). */
  private const val MAX_IDLE_ROUNDS = 300

  /** Keep feeding a little past the end: B-frames come out of the decoder in a new order. */
  private const val FEED_PAST_END_US = 500_000L

  /**
   * Frames from [startMs] in steps of [stepMs] ([count] of them), each at most [maxDecodeDim]
   * on its longer side and turned like the video plays. Durations follow the video: a frame that
   * stays on screen for several steps lasts that long.
   */
  fun read(
    context: Context,
    uri: Uri,
    startMs: Long,
    stepMs: Int,
    count: Int,
    maxDecodeDim: Int,
    onRead: (done: Int, total: Int) -> Unit
  ): List<Pair<Bitmap, Int>> {
    val extractor = MediaExtractor()
    var codec: MediaCodec? = null
    val kept = ArrayList<Bitmap>(count)
    var ok = false
    try {
      if (uri.scheme == "file" && uri.path != null) {
        extractor.setDataSource(uri.path!!)
      } else {
        extractor.setDataSource(context, uri, null)
      }
      val track = (0 until extractor.trackCount).firstOrNull {
        extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("video/") == true
      } ?: throw IllegalStateException("no video track")
      extractor.selectTrack(track)
      val format = extractor.getTrackFormat(track)
      val mime = format.getString(MediaFormat.KEY_MIME)!!
      val rotation = if (format.containsKey(
          MediaFormat.KEY_ROTATION
        )
      ) {
        format.getInteger(MediaFormat.KEY_ROTATION)
      } else {
        0
      }
      format.setInteger(
        MediaFormat.KEY_COLOR_FORMAT,
        MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible
      )

      val decoder = MediaCodec.createDecoderByType(mime)
      codec = decoder
      decoder.configure(format, null, null, 0)
      decoder.start()

      val startUs = startMs * 1000L
      val picker = VideoFramePicker(startUs, stepMs * 1000L, count)
      extractor.seekTo(startUs, MediaExtractor.SEEK_TO_PREVIOUS_SYNC)

      val info = MediaCodec.BufferInfo()
      var inputDone = false
      var idle = 0
      while (!picker.done) {
        var progressed = false
        if (!inputDone) {
          val inIdx = decoder.dequeueInputBuffer(DEQUEUE_TIMEOUT_US)
          if (inIdx >= 0) {
            val buf = decoder.getInputBuffer(inIdx)!!
            val size = extractor.readSampleData(buf, 0)
            val sampleUs = extractor.sampleTime
            if (size < 0 || sampleUs > picker.endUs + FEED_PAST_END_US) {
              decoder.queueInputBuffer(inIdx, 0, 0, 0L, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
              inputDone = true
            } else {
              decoder.queueInputBuffer(inIdx, 0, size, sampleUs, 0)
              extractor.advance()
            }
            progressed = true
          }
        }

        val outIdx = decoder.dequeueOutputBuffer(info, DEQUEUE_TIMEOUT_US)
        if (outIdx >= 0) {
          progressed = true
          val eos = (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0
          if (info.size > 0 && picker.offer(info.presentationTimeUs)) {
            val image = decoder.getOutputImage(outIdx) ?: throw IllegalStateException("no image")
            val bmp = try {
              toBitmap(image, maxDecodeDim, rotation)
            } finally {
              image.close()
            }
            kept.add(bmp)
            onRead(kept.size.coerceAtMost(count), count)
          }
          decoder.releaseOutputBuffer(outIdx, false)
          if (eos || info.presentationTimeUs > picker.endUs) break
        }
        idle = if (progressed) 0 else idle + 1
        if (idle > MAX_IDLE_ROUNDS) throw IllegalStateException("decoder stalled")
      }

      val counts = picker.finish()
      if (counts.size != kept.size || kept.isEmpty()) throw IllegalStateException("no frames")
      ok = true
      return kept.mapIndexed { i, bmp -> bmp to counts[i] * stepMs }
    } finally {
      if (!ok) kept.forEach { if (!it.isRecycled) it.recycle() }
      try {
        codec?.stop()
      } catch (_: Exception) {}
      try {
        codec?.release()
      } catch (_: Exception) {}
      extractor.release()
    }
  }

  /** The visible part of [image], at most [maxDim] on its longer side, turned by [rotation]. */
  private fun toBitmap(image: Image, maxDim: Int, rotation: Int): Bitmap {
    val crop = image.cropRect
    val w = crop.width()
    val h = crop.height()
    // Skip pixels by a whole step first (cheap), then scale the rest smoothly.
    val longer = maxOf(w, h)
    val step = (longer / maxDim.coerceAtLeast(1)).coerceAtLeast(1)
    val planes = image.planes
    fun plane(i: Int): YuvToArgb.Plane {
      val p = planes[i]
      val buf = p.buffer
      val bytes = ByteArray(buf.remaining())
      buf.get(bytes)
      return YuvToArgb.Plane(bytes, p.rowStride, p.pixelStride)
    }
    val argb = YuvToArgb.convert(plane(0), plane(1), plane(2), crop.left, crop.top, w, h, step)
    val outW = YuvToArgb.outSize(w, step)
    val outH = YuvToArgb.outSize(h, step)
    var bmp = Bitmap.createBitmap(argb, outW, outH, Bitmap.Config.ARGB_8888)

    val scale = minOf(1f, maxDim.toFloat() / maxOf(outW, outH))
    if (scale < 1f || rotation % 360 != 0) {
      val m = Matrix().apply {
        postScale(scale, scale)
        postRotate(rotation.toFloat())
      }
      val turned = Bitmap.createBitmap(bmp, 0, 0, outW, outH, m, true)
      if (turned !== bmp) bmp.recycle()
      bmp = turned
    }
    return bmp
  }
}
