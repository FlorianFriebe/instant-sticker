package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import android.media.MediaMetadataRetriever
import android.net.Uri
import kotlin.math.max
import kotlin.math.min

/**
 * "Start und Ende erkennen": reads a screen recording in the GIF's area and finds one clean
 * run of the loop (see [LoopFinder] for the math).
 */
object LoopDetector {

  /** Coarse sampling while searching, fine sampling at the loop's seam. */
  private const val COARSE_MS = 125L
  private const val FINE_MS = 40L
  private const val SCAN_LIMIT_MS = 12_000L
  private const val GRID = 16

  /** [GRID]×[GRID] pixels inside the crop ([cx], [cy], [cw], [ch] from 0 to 1) of [bmp]. */
  private fun sample(bmp: Bitmap, cx: Float, cy: Float, cw: Float, ch: Float): IntArray {
    val out = IntArray(GRID * GRID)
    for (gy in 0 until GRID) {
      val y = ((cy + ch * (gy + 0.5f) / GRID) * bmp.height).toInt().coerceIn(0, bmp.height - 1)
      for (gx in 0 until GRID) {
        val x = ((cx + cw * (gx + 0.5f) / GRID) * bmp.width).toInt().coerceIn(0, bmp.width - 1)
        out[gy * GRID + gx] = bmp.getPixel(x, y)
      }
    }
    return out
  }

  /** Start and end (ms) of one loop of the GIF inside the crop, or null when none repeats. */
  fun detect(context: Context, uri: Uri, cx: Float, cy: Float, cw: Float, ch: Float): Pair<Long, Long>? {
    val retriever = SmartCropDetector.openRetriever(context, uri)
    try {
      val durMs = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L
      if (durMs < 1_000L) return null
      val read = { ms: Long ->
        SmartCropDetector.frameAt(retriever, ms)?.let { bmp ->
          val s = sample(bmp, cx, cy, cw, ch)
          bmp.recycle()
          s
        }
      }
      val coarse = ArrayList<IntArray>()
      var t = 0L
      while (t < min(durMs, SCAN_LIMIT_MS)) {
        coarse.add(read(t) ?: return null)
        t += COARSE_MS
      }
      val loop = LoopFinder.findLoop(coarse, minPeriod = 4) ?: return null
      val startMs = loop.start * COARSE_MS
      val periodMs = loop.period * COARSE_MS
      val window = { center: Long ->
        (-3..3).mapNotNull { i ->
          val ms = center + i * FINE_MS
          if (ms < 0 || ms >= durMs) null else read(ms)?.let { ms to it }
        }
      }
      val (s, e) = LoopFinder.refine(window(startMs), window(startMs + periodMs), periodMs, COARSE_MS)
        ?: (startMs to startMs + periodMs)
      return max(0L, s) to min(durMs, e)
    } finally {
      try {
        retriever.release()
      } catch (_: Exception) {}
    }
  }
}
