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
import com.frieb.wasticker.render.FrameTiming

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
   * Frames from [startMs] in steps of [stepUs] ([count] of them), each at most [maxDecodeDim]
   * on its longer side and turned like the video plays. Durations follow the video: a frame that
   * stays on screen for several steps lasts that long, and together they last [count] steps.
   */
  fun read(
    context: Context,
    uri: Uri,
    startMs: Long,
    stepUs: Long,
    count: Int,
    maxDecodeDim: Int,
    onRead: (done: Int, total: Int) -> Unit
  ): List<Pair<Bitmap, Int>> =
    decode(context, uri, startMs * 1000L, stepUs, count, onRead, Bitmap::recycle) { image, rotation ->
      toBitmap(image, maxDecodeDim, rotation)
    }.let { frames -> frames.map { it.first }.zip(FrameTiming.toMs(frames.map { it.second * stepUs })) }

  /**
   * The colour grid ([FrameGrid]) of [crop] at [count] moments from [startUs] on, [stepUs] apart.
   * Reads single pixels straight from the decoder's output, without building bitmaps.
   */
  fun grids(
    context: Context,
    uri: Uri,
    startUs: Long,
    stepUs: Long,
    count: Int,
    crop: FrameGrid.Crop
  ): List<IntArray> =
    decode(context, uri, startUs, stepUs, count, { _, _ -> }, {}) { image, rotation -> toGrid(image, crop, rotation) }
      .flatMap { (grid, steps) -> List(steps) { grid } }

  /** Runs the decoder once; each kept frame goes through [convert], with the number of steps it covers. */
  private fun <T> decode(
    context: Context,
    uri: Uri,
    startUs: Long,
    stepUs: Long,
    count: Int,
    onRead: (done: Int, total: Int) -> Unit,
    release: (T) -> Unit,
    convert: (image: Image, rotation: Int) -> T
  ): List<Pair<T, Int>> {
    val extractor = MediaExtractor()
    var codec: MediaCodec? = null
    val kept = ArrayList<T>(count)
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

      val picker = VideoFramePicker(startUs, stepUs, count)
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
            val frame = try {
              convert(image, rotation)
            } finally {
              image.close()
            }
            kept.add(frame)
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
      return kept.mapIndexed { i, frame -> frame to counts[i] }
    } finally {
      if (!ok) kept.forEach(release)
      try {
        codec?.stop()
      } catch (_: Exception) {}
      try {
        codec?.release()
      } catch (_: Exception) {}
      extractor.release()
    }
  }

  private fun toGrid(image: Image, crop: FrameGrid.Crop, rotation: Int): IntArray {
    val visible = image.cropRect
    val planes = image.planes
    val buffers = planes.map { it.buffer }
    fun sample(plane: Int, x: Int, y: Int): Int {
      val at = y * planes[plane].rowStride + x * planes[plane].pixelStride
      return buffers[plane].get(at.coerceAtMost(buffers[plane].limit() - 1)).toInt() and 0xFF
    }
    return FrameGrid.cells(visible.width(), visible.height(), rotation, crop) { x, y ->
      val px = visible.left + x
      val py = visible.top + y
      YuvToArgb.argb(sample(0, px, py), sample(1, px shr 1, py shr 1), sample(2, px shr 1, py shr 1))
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
