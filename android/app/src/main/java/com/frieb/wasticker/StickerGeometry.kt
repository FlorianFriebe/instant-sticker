package com.frieb.wasticker

import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Pure sticker math used by [WebpStickerEngine]: crop/layout geometry, meme
 * text wrapping, frame subsampling and timing. No Android imports, so it is
 * covered by plain JVM unit tests (StickerGeometryTest).
 */
object StickerGeometry {

  const val STICKER_SIZE = 512

  /** Where a crop of the source lands on the 512×512 sticker canvas. */
  data class StickerLayout(
    val srcLeft: Int,
    val srcTop: Int,
    val srcRight: Int,
    val srcBottom: Int,
    val dstLeft: Float,
    val dstTop: Float,
    val dstWidth: Float,
    val dstHeight: Float,
    val cornerRadius: Float,
    val hasBorder: Boolean,
    val borderStrokeWidth: Float
  )

  /**
   * Fits the normalized crop of a [srcWidth]×[srcHeight] source centered into
   * the sticker, leaving room for the border stroke.
   */
  fun computeLayout(
    srcWidth: Int,
    srcHeight: Int,
    cropX: Float,
    cropY: Float,
    cropWidth: Float,
    cropHeight: Float,
    cornerRadiusRatio: Float,
    borderStyle: String,
    borderWidthPx: Int
  ): StickerLayout {
    val srcW = srcWidth.coerceAtLeast(1)
    val srcH = srcHeight.coerceAtLeast(1)

    val cx = cropX.coerceIn(0f, 0.98f)
    val cy = cropY.coerceIn(0f, 0.98f)
    val cw = cropWidth.coerceIn(0.02f, 1f - cx)
    val ch = cropHeight.coerceIn(0.02f, 1f - cy)

    val srcLeft = (cx * srcW).roundToInt().coerceIn(0, srcW - 1)
    val srcTop = (cy * srcH).roundToInt().coerceIn(0, srcH - 1)
    val srcRight = ((cx + cw) * srcW).roundToInt().coerceIn(srcLeft + 1, srcW)
    val srcBottom = ((cy + ch) * srcH).roundToInt().coerceIn(srcTop + 1, srcH)

    val cropW = (srcRight - srcLeft).toFloat()
    val cropH = (srcBottom - srcTop).toFloat()

    val hasBorder = borderStyle != "none" && borderWidthPx > 0
    val strokeW = if (hasBorder) borderWidthPx.toFloat().coerceIn(2f, 28f) else 0f

    // Leave margin for stroke so outer edge never gets clipped at 0 or 512
    val margin = if (hasBorder) (strokeW / 2f + 2f) else 0f
    val maxAvail = STICKER_SIZE - margin * 2f

    val scale = min(maxAvail / cropW, maxAvail / cropH)
    val dstW = (cropW * scale).coerceAtLeast(4f)
    val dstH = (cropH * scale).coerceAtLeast(4f)
    val dstLeft = (STICKER_SIZE - dstW) / 2f
    val dstTop = (STICKER_SIZE - dstH) / 2f

    val minSide = min(dstW, dstH)
    val radius = (minSide * cornerRadiusRatio.coerceIn(0f, 0.5f)).coerceAtLeast(0f)

    return StickerLayout(
      srcLeft = srcLeft,
      srcTop = srcTop,
      srcRight = srcRight,
      srcBottom = srcBottom,
      dstLeft = dstLeft,
      dstTop = dstTop,
      dstWidth = dstW,
      dstHeight = dstH,
      cornerRadius = radius,
      hasBorder = hasBorder,
      borderStrokeWidth = strokeW
    )
  }

  /** Meme text size for a frame of [rectWidth]×[rectHeight] (22..84 px). */
  fun memeTextBaseSize(rectWidth: Float, rectHeight: Float, scale: Float): Float =
    (min(rectWidth, rectHeight) * 0.145f * scale.coerceIn(0.65f, 1.5f))
      .coerceIn(22f, 84f)

  /**
   * Splits [text] into at most 2 lines no wider than [maxW]; everything that
   * does not fit on line 1 goes on line 2. [measure] returns a string's width.
   */
  fun wrapLines(text: String, maxW: Float, measure: (String) -> Float): List<String> {
    if (measure(text) <= maxW) return listOf(text)
    val words = text.split(Regex("\\s+"))
    if (words.size <= 1) return listOf(text)
    val lines = mutableListOf<String>()
    var current = words[0]
    for (i in 1 until words.size) {
      val candidate = "$current ${words[i]}"
      if (measure(candidate) <= maxW) {
        current = candidate
      } else {
        lines.add(current)
        current = words[i]
        if (lines.size == 1 && i < words.size - 1) {
          // Put remainder on 2nd line
          val rest = words.subList(i, words.size).joinToString(" ")
          lines.add(rest)
          return lines
        }
      }
    }
    lines.add(current)
    return lines.take(2)
  }

  /**
   * Evenly picks [maxFrames] frames and spreads the total duration across
   * them (24..10 000 ms each). Returns [frames] unchanged if already small enough.
   */
  fun <T> subsampleFrames(frames: List<Pair<T, Int>>, maxFrames: Int): List<Pair<T, Int>> {
    if (frames.size <= maxFrames || maxFrames < 2) return frames
    val totalDuration = frames.sumOf { it.second }.coerceAtLeast(100)
    val out = ArrayList<Pair<T, Int>>(maxFrames)
    val step = frames.size.toDouble() / maxFrames.toDouble()
    val perFrameDuration = (totalDuration / maxFrames).coerceIn(24, 10_000)
    for (i in 0 until maxFrames) {
      val idx = (i * step).toInt().coerceIn(0, frames.size - 1)
      out.add(frames[idx].first to perFrameDuration)
    }
    return out
  }

  /** Playback speed accepted by the renderer. */
  fun clampSpeed(speedMultiplier: Float): Float = speedMultiplier.coerceIn(0.4f, 2.5f)

  /** Frame duration after applying an already clamped speed (20..10 000 ms). */
  fun speedAdjustedDurationMs(durationMs: Int, safeSpeed: Float): Int =
    (durationMs / safeSpeed).roundToInt().coerceIn(20, 10_000)

  /** Uniform frame duration of the in-app preview loop (33..500 ms). */
  fun previewFrameDurationMs(frameDurationsMs: List<Int>, safeSpeed: Float): Int {
    val totalRawMs = frameDurationsMs.sum().coerceAtLeast(300)
    return ((totalRawMs.toFloat() / frameDurationsMs.size.toFloat()) / safeSpeed)
      .roundToInt()
      .coerceIn(33, 500)
  }

  /** Index into [frameCount] frames for thumbnail [i] of [count], spread evenly. */
  fun thumbnailFrameIndex(i: Int, count: Int, frameCount: Int): Int =
    ((i.toFloat() / max(1, count - 1)) * (frameCount - 1))
      .roundToInt()
      .coerceIn(0, frameCount - 1)

  fun isGifHeader(bytes: ByteArray): Boolean {
    if (bytes.size < 6) return false
    val hdr = String(bytes, 0, 6, Charsets.US_ASCII)
    return hdr == "GIF87a" || hdr == "GIF89a"
  }
}
