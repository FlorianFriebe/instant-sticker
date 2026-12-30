package com.frieb.wasticker.media

import android.content.Context
import android.media.MediaMetadataRetriever
import android.net.Uri
import com.frieb.wasticker.render.StickerGeometry
import com.frieb.wasticker.render.WebpAnimMuxer
import java.io.File
import kotlin.math.min
import kotlin.math.roundToLong

/**
 * "Start und Ende erkennen": reads every frame of a screen recording (or of a GIF file) in the
 * GIF's area and finds one clean run of the loop (see [LoopFinder] for the math).
 */
object LoopDetector {

  /** 30 samples per second, as many as a sticker can show. */
  private const val STEP_US = 33_333L
  private const val SCAN_LIMIT_US = 12_000_000L

  /** A longer recording is read in up to three pieces that overlap, until one holds the loop. */
  private const val SCAN_OVERLAP_US = 4_000_000L
  private const val SCAN_PIECES = 3

  /** Seeking to single frames is slow, so the fallback looks less often. */
  private const val FALLBACK_STEP_US = 100_000L
  private const val HEADER_BYTES = 64

  /**
   * Start and end (ms) of one run of the GIF inside the crop, or null when none repeats. A recording
   * is searched from [fromMs] on.
   */
  fun detect(
    context: Context,
    uri: Uri,
    cx: Float,
    cy: Float,
    cw: Float,
    ch: Float,
    fromMs: Long = 0
  ): Pair<Long, Long>? {
    val crop = FrameGrid.Crop(cx, cy, cw, ch)
    if (isImageFile(context, uri)) return detectInFile(context, uri, crop)

    val endUs = durationMs(context, uri) * 1000L
    var fromUs = fromMs.coerceAtLeast(0) * 1000L
    repeat(SCAN_PIECES) {
      if (endUs - fromUs < 1_000_000L) return null
      val lengthUs = min(endUs - fromUs, SCAN_LIMIT_US)
      detectInPiece(context, uri, fromUs, lengthUs, crop)?.let { return it }
      if (fromUs + lengthUs >= endUs) return null
      fromUs += SCAN_LIMIT_US - SCAN_OVERLAP_US
    }
    return null
  }

  private fun detectInPiece(
    context: Context,
    uri: Uri,
    fromUs: Long,
    lengthUs: Long,
    crop: FrameGrid.Crop
  ): Pair<Long, Long>? {
    val samples = try {
      SequentialVideoFrames.grids(context, uri, fromUs, STEP_US, (lengthUs / STEP_US).toInt(), crop)
    } catch (_: Exception) {
      return toRange(LoopFinder.findRun(seekSamples(context, uri, fromUs, lengthUs, crop)), fromUs, FALLBACK_STEP_US)
    }
    return toRange(LoopFinder.findRun(samples), fromUs, STEP_US)
  }

  private fun toRange(run: LoopFinder.Run?, fromUs: Long, stepUs: Long): Pair<Long, Long>? {
    if (run == null) return null
    val start = (fromUs + run.start * stepUs) / 1000.0
    return start.roundToLong() to (start + run.period * stepUs / 1000.0).roundToLong()
  }

  private fun durationMs(context: Context, uri: Uri): Long = withRetriever(context, uri) {
    it.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L
  }

  private fun <T> withRetriever(context: Context, uri: Uri, block: (MediaMetadataRetriever) -> T): T {
    val retriever = SmartCropDetector.openRetriever(context, uri)
    try {
      return block(retriever)
    } finally {
      try {
        retriever.release()
      } catch (_: Exception) {}
    }
  }

  /** Fallback without an own decoder; an unreadable frame counts as "still the one before". */
  private fun seekSamples(
    context: Context,
    uri: Uri,
    fromUs: Long,
    lengthUs: Long,
    crop: FrameGrid.Crop
  ): List<IntArray> =
    withRetriever(context, uri) { retriever ->
      val out = ArrayList<IntArray>()
      for (us in fromUs until fromUs + lengthUs step FALLBACK_STEP_US) {
        val bmp = SmartCropDetector.frameAt(retriever, us / 1000L)
        if (bmp == null) {
          out.lastOrNull()?.let { out.add(it) }
        } else {
          out.add(FrameGrid.cells(bmp.width, bmp.height, 0, crop, bmp::getPixel))
          bmp.recycle()
        }
      }
      out
    }

  /** GIF and WebP start with their name; videos do not. */
  private fun isImageFile(context: Context, uri: Uri): Boolean {
    val head = ByteArray(HEADER_BYTES)
    val stream = if (uri.scheme == "file" && uri.path != null) {
      File(uri.path!!).inputStream()
    } else {
      context.contentResolver.openInputStream(uri) ?: return false
    }
    val read = stream.use { it.read(head) }
    return read >= 12 && (StickerGeometry.isGifHeader(head) || WebpAnimMuxer.isWebp(head))
  }

  /** A GIF or animated WebP that holds the same run several times. */
  private fun detectInFile(context: Context, uri: Uri, crop: FrameGrid.Crop): Pair<Long, Long>? {
    val bytes = MediaFrames.openInputBytes(context, uri) ?: return null
    val grids = ArrayList<IntArray>()
    val delays = ArrayList<Int>()
    MediaFrames.forEachAnimationFrame(bytes) { bmp, delayMs ->
      grids.add(FrameGrid.cells(bmp.width, bmp.height, 0, crop, bmp::getPixel))
      delays.add(delayMs)
    }
    return LoopFinder.exactRun(grids, delays)?.let { 0L to it }
  }
}
