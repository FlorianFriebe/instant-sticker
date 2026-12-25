package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import androidx.exifinterface.media.ExifInterface
import com.bumptech.glide.gifdecoder.GifDecoder
import com.bumptech.glide.gifdecoder.StandardGifDecoder
import com.frieb.wasticker.render.FrameTiming
import com.frieb.wasticker.render.StickerGeometry
import com.frieb.wasticker.render.WebpAnimMuxer
import java.io.File
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** Reads source media into bitmaps: photos (EXIF-rotated), GIF / animated WebP / video frames, trim thumbnails. */
object MediaFrames {

  /** Longest clip an animated sticker may use. */
  private const val MAX_DURATION_MS = 10_000L

  private class SimpleGifBitmapProvider : GifDecoder.BitmapProvider {
    override fun obtain(width: Int, height: Int, config: Bitmap.Config): Bitmap =
      Bitmap.createBitmap(width, height, config)

    override fun release(bitmap: Bitmap) {
      if (!bitmap.isRecycled) bitmap.recycle()
    }

    override fun obtainByteArray(size: Int): ByteArray = ByteArray(size)
    override fun release(bytes: ByteArray) {}
    override fun obtainIntArray(size: Int): IntArray = IntArray(size)
    override fun release(array: IntArray) {}
  }

  fun extractTimelineThumbnails(
    context: Context,
    uri: Uri,
    kind: String,
    count: Int = 8
  ): List<File> {
    val safeCount = count.coerceIn(4, 12)
    val thumbDir = File(context.cacheDir, "trim_thumbs").apply {
      if (exists()) listFiles()?.forEach { it.delete() } else mkdirs()
    }
    val stamp = System.currentTimeMillis()
    val outFiles = ArrayList<File>(safeCount)

    if (kind == "gif") {
      val rawBytes = openInputBytes(context, uri) ?: return emptyList()
      val allFrames = when {
        StickerGeometry.isGifHeader(rawBytes) -> extractGifFrames(rawBytes, 0L, 60_000L)
        WebpAnimMuxer.isAnimatedWebp(rawBytes) -> extractAnimatedWebpFrames(rawBytes, 0L, 60_000L)
        else -> emptyList()
      }
      if (allFrames.isEmpty()) return emptyList()
      try {
        for (i in 0 until safeCount) {
          val idx = StickerGeometry.thumbnailFrameIndex(i, safeCount, allFrames.size)
          val bmp = allFrames[idx].first
          val scaled = scaleThumb(bmp, 120)
          val f = File(thumbDir, "t_${stamp}_$i.jpg")
          f.outputStream().use { scaled.compress(Bitmap.CompressFormat.JPEG, 72, it) }
          if (scaled !== bmp && !scaled.isRecycled) scaled.recycle()
          outFiles.add(f)
        }
      } finally {
        allFrames.forEach { (b, _) -> if (!b.isRecycled) b.recycle() }
      }
      return outFiles
    }

    val retriever = MediaMetadataRetriever()
    try {
      if (uri.scheme == "file" && uri.path != null) {
        retriever.setDataSource(uri.path)
      } else {
        retriever.setDataSource(context, uri)
      }
      val totalDurMs = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)
        ?.toLongOrNull()
        ?.coerceAtLeast(300L) ?: 4000L

      for (i in 0 until safeCount) {
        val ratio = if (safeCount > 1) i.toFloat() / (safeCount - 1).toFloat() else 0f
        val timeUs = (ratio * (totalDurMs - 50L).coerceAtLeast(0L)).toLong() * 1000L
        val bmp = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
          retriever.getScaledFrameAtTime(
            timeUs,
            MediaMetadataRetriever.OPTION_CLOSEST_SYNC,
            140,
            140
          ) ?: retriever.getScaledFrameAtTime(timeUs, MediaMetadataRetriever.OPTION_CLOSEST, 140, 140)
        } else {
          retriever.getFrameAtTime(timeUs, MediaMetadataRetriever.OPTION_CLOSEST_SYNC)
        }
        if (bmp != null) {
          val scaled = scaleThumb(bmp, 120)
          val f = File(thumbDir, "t_${stamp}_$i.jpg")
          f.outputStream().use { scaled.compress(Bitmap.CompressFormat.JPEG, 72, it) }
          if (scaled !== bmp && !scaled.isRecycled) scaled.recycle()
          if (!bmp.isRecycled) bmp.recycle()
          outFiles.add(f)
        }
      }
    } catch (_: Exception) {
    } finally {
      try {
        retriever.release()
      } catch (_: Exception) {}
    }
    return outFiles
  }

  private fun scaleThumb(src: Bitmap, maxDim: Int): Bitmap {
    val w = src.width.coerceAtLeast(1)
    val h = src.height.coerceAtLeast(1)
    val m = max(w, h)
    if (m <= maxDim) return src
    val s = maxDim.toFloat() / m.toFloat()
    return Bitmap.createScaledBitmap(
      src,
      (w * s).roundToInt().coerceAtLeast(16),
      (h * s).roundToInt().coerceAtLeast(16),
      true
    )
  }

  internal fun openInputBytes(context: Context, uri: Uri): ByteArray? {
    return try {
      if (uri.scheme == "file" && uri.path != null) {
        File(uri.path!!).readBytes()
      } else {
        context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
      }
    } catch (_: Exception) {
      null
    }
  }

  internal fun extractGifFrames(
    gifBytes: ByteArray,
    trimStartMs: Long,
    trimEndMs: Long,
    onRead: (done: Int, total: Int) -> Unit = { _, _ -> }
  ): List<Pair<Bitmap, Int>> {
    val decoder = StandardGifDecoder(SimpleGifBitmapProvider())
    val collected = mutableListOf<Pair<Bitmap, Int>>()
    try {
      decoder.read(gifBytes)
      val totalCount = decoder.frameCount
      if (totalCount <= 0) return emptyList()

      val start = max(0L, trimStartMs)
      val effectiveEnd = if (trimEndMs > start) {
        min(trimEndMs, start + MAX_DURATION_MS)
      } else {
        start + MAX_DURATION_MS
      }

      var elapsedMs = 0L

      for (i in 0 until totalCount) {
        onRead(i + 1, totalCount)
        decoder.advance()
        val delay = gifDelayMs(decoder.nextDelay)
        val frameEnd = elapsedMs + delay
        if (frameEnd > start && elapsedMs < effectiveEnd) {
          val frameBmp = decoder.nextFrame
          if (frameBmp != null) {
            collected.add(frameBmp to FrameTiming.inside(elapsedMs, frameEnd, start, effectiveEnd))
          }
        }
        elapsedMs = frameEnd
        if (elapsedMs >= effectiveEnd && collected.size >= 2) break
      }
    } catch (failure: Throwable) {
      collected.forEach { (frame, _) -> frame.recycle() }
      throw failure
    } finally {
      decoder.clear()
    }
    // Cap raw frame count in memory to 70 frames
    if (collected.size > 70) {
      val kept = StickerGeometry.subsampleFrames(collected, 65)
      val keptSet = kept.map { it.first }.toSet()
      collected.forEach { (b, _) ->
        if (b !in keptSet && !b.isRecycled) b.recycle()
      }
      return kept
    }
    return collected
  }

  /** Hands every frame of a GIF or animated WebP to [use], one at a time; the bitmap is recycled after it. */
  internal fun forEachAnimationFrame(bytes: ByteArray, use: (frame: Bitmap, delayMs: Int) -> Unit) {
    if (!StickerGeometry.isGifHeader(bytes)) {
      val frames = WebpAnimMuxer.decodeAnimatedWebpFrames(bytes)
      try {
        frames.forEach { use(it.bitmap, it.durationMs) }
      } finally {
        frames.forEach { if (!it.bitmap.isRecycled) it.bitmap.recycle() }
      }
      return
    }
    val decoder = StandardGifDecoder(SimpleGifBitmapProvider())
    try {
      decoder.read(bytes)
      for (i in 0 until decoder.frameCount) {
        decoder.advance()
        val frame = decoder.nextFrame ?: continue
        try {
          use(frame, gifDelayMs(decoder.nextDelay))
        } finally {
          frame.recycle()
        }
      }
    } finally {
      decoder.clear()
    }
  }

  /** Browsers show very short GIF delays slower; the sticker does the same. */
  private fun gifDelayMs(rawDelay: Int): Int = if (rawDelay < 20) 80 else rawDelay

  internal fun extractAnimatedWebpFrames(
    webpBytes: ByteArray,
    trimStartMs: Long,
    trimEndMs: Long
  ): List<Pair<Bitmap, Int>> {
    val all = WebpAnimMuxer.decodeAnimatedWebpFrames(webpBytes)
    if (all.isEmpty()) return emptyList()
    val start = max(0L, trimStartMs)
    val effectiveEnd = if (trimEndMs > start) {
      min(trimEndMs, start + MAX_DURATION_MS)
    } else {
      start + MAX_DURATION_MS
    }

    val out = mutableListOf<Pair<Bitmap, Int>>()
    var elapsed = 0L
    for (f in all) {
      val nextElapsed = elapsed + f.durationMs
      if (nextElapsed > start && elapsed < effectiveEnd) {
        out.add(f.bitmap to FrameTiming.inside(elapsed, nextElapsed, start, effectiveEnd))
      } else {
        if (!f.bitmap.isRecycled) f.bitmap.recycle()
      }
      elapsed = nextElapsed
    }
    if (out.isEmpty() && all.isNotEmpty()) {
      // Fallback: decode again first frame if trim missed
      val rerun = WebpAnimMuxer.decodeAnimatedWebpFrames(webpBytes)
      return rerun.map { it.bitmap to it.durationMs }
    }
    return out
  }

  internal fun extractVideoFrames(
    context: Context,
    uri: Uri,
    trimStartMs: Long,
    trimEndMs: Long,
    maxFramesCap: Int = 60,
    maxDecodeDim: Int = 960,
    onRead: (done: Int, total: Int) -> Unit = { _, _ -> }
  ): List<Pair<Bitmap, Int>> {
    val retriever = MediaMetadataRetriever()
    try {
      if (uri.scheme == "file" && uri.path != null) {
        retriever.setDataSource(uri.path)
      } else {
        retriever.setDataSource(context, uri)
      }
      val durStr = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)
      val totalDurMs = durStr?.toLongOrNull() ?: 4000L

      val startMs = trimStartMs.coerceIn(0L, max(0L, totalDurMs - 200L))
      val rawEnd = if (trimEndMs > startMs + 150L) trimEndMs else totalDurMs
      val endMs = min(totalDurMs, min(rawEnd, startMs + MAX_DURATION_MS))
      val clipDurationMs = (endMs - startMs).coerceAtLeast(300L)

      // Up to 30 per second, as many as the sticker can hold (was a fixed 10–14 per second).
      val frameCount = StickerGeometry.videoFrameCount(clipDurationMs, maxFramesCap)
      val stepUs = clipDurationMs * 1000L / frameCount

      // One pass through the decoder (fast); the old seek per frame stays as the fallback.
      try {
        return SequentialVideoFrames.read(context, uri, startMs, stepUs, frameCount, maxDecodeDim, onRead)
      } catch (_: Exception) {
        onRead(0, frameCount)
      } catch (_: OutOfMemoryError) {
        onRead(0, frameCount)
      }

      val videoW = retriever
        .extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)
        ?.toIntOrNull() ?: 720
      val videoH = retriever
        .extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)
        ?.toIntOrNull() ?: 1280
      val maxDim = max(videoW, videoH).coerceAtLeast(1)
      val decodeScale = min(1f, maxDecodeDim.toFloat() / maxDim.toFloat())
      val scaledW = (videoW * decodeScale).roundToInt().coerceAtLeast(64)
      val scaledH = (videoH * decodeScale).roundToInt().coerceAtLeast(64)

      val frames = ArrayList<Pair<Bitmap, Long>>(frameCount)
      for (i in 0 until frameCount) {
        val timeUs = startMs * 1000L + i * stepUs
        val bmp = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
          retriever.getScaledFrameAtTime(
            timeUs,
            MediaMetadataRetriever.OPTION_CLOSEST,
            scaledW,
            scaledH
          )
        } else {
          retriever.getFrameAtTime(timeUs, MediaMetadataRetriever.OPTION_CLOSEST)
        }
        // An unreadable frame leaves its time to the one before.
        if (bmp != null) {
          frames.add(bmp to (i + 1) * stepUs - frames.sumOf { it.second })
        } else if (frames.isNotEmpty()) {
          val (last, us) = frames.last()
          frames[frames.lastIndex] = last to us + stepUs
        }
        onRead(i + 1, frameCount)
      }
      return frames.map { it.first }.zip(FrameTiming.toMs(frames.map { it.second }))
    } finally {
      try {
        retriever.release()
      } catch (_: Exception) {}
    }
  }

  /**
   * The picture upright, its longer side at most [maxDimension]: exactly that long when the file is
   * bigger (never half of it, which made tall screenshots blurry).
   */
  fun decodeOrientedBitmap(context: Context, uri: Uri, maxDimension: Int = 2048): Bitmap? {
    val boundsOpts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    context.contentResolver.openInputStream(uri)?.use {
      BitmapFactory.decodeStream(it, null, boundsOpts)
    }
    val rawW = boundsOpts.outWidth
    val rawH = boundsOpts.outHeight
    if (rawW <= 0 || rawH <= 0) return null

    val decoded = decodeSampled(context, uri, sampleSizeFor(rawW, rawH, maxDimension)) ?: return null
    val bmp = shrinkTo(decoded, maxDimension)

    val rotation = try {
      context.contentResolver.openInputStream(uri)?.use { stream ->
        val exif = ExifInterface(stream)
        when (
          exif.getAttributeInt(
            ExifInterface.TAG_ORIENTATION,
            ExifInterface.ORIENTATION_NORMAL
          )
        ) {
          ExifInterface.ORIENTATION_ROTATE_90 -> 90f
          ExifInterface.ORIENTATION_ROTATE_180 -> 180f
          ExifInterface.ORIENTATION_ROTATE_270 -> 270f
          else -> 0f
        }
      } ?: 0f
    } catch (_: Exception) {
      0f
    }

    if (rotation == 0f) return bmp
    val matrix = Matrix().apply { postRotate(rotation) }
    val rotated = Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, matrix, true)
    if (rotated !== bmp) bmp.recycle()
    return rotated
  }

  /**
   * Largest power of two that still leaves a [width]×[height] picture at least [maxDimension] long; more
   * when it would not fit in [MAX_PIXELS], because a 50 or 108 megapixel photo alone fills the phone's memory.
   */
  internal fun sampleSizeFor(width: Int, height: Int, maxDimension: Int): Int {
    val longSide = max(width, height)
    var sampleSize = 1
    while (longSide / (sampleSize * 2) >= maxDimension) sampleSize *= 2
    while ((width / sampleSize).toLong() * (height / sampleSize) > MAX_PIXELS) sampleSize *= 2
    return sampleSize
  }

  /** Most pixels read from a file at once (80 MB). */
  private const val MAX_PIXELS = 20_000_000L

  /** Reads the file at 1/[sampleSize]; half of that when the phone has no memory for it. */
  private fun decodeSampled(context: Context, uri: Uri, sampleSize: Int): Bitmap? {
    val options = BitmapFactory.Options().apply {
      inSampleSize = sampleSize
      inPreferredConfig = Bitmap.Config.ARGB_8888
    }
    return try {
      context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, options) }
    } catch (e: OutOfMemoryError) {
      if (sampleSize >= 16) throw e
      decodeSampled(context, uri, sampleSize * 2)
    }
  }

  private fun shrinkTo(bmp: Bitmap, maxDimension: Int): Bitmap {
    val long = max(bmp.width, bmp.height)
    if (long <= maxDimension) return bmp
    val w = (bmp.width.toLong() * maxDimension / long).toInt().coerceAtLeast(1)
    val h = (bmp.height.toLong() * maxDimension / long).toInt().coerceAtLeast(1)
    val small = Bitmap.createScaledBitmap(bmp, w, h, true)
    if (small !== bmp) bmp.recycle()
    return small
  }
}
