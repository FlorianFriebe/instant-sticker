package com.frieb.wasticker.media

import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** Pure helpers for "Freistellen" (subject cut-out), kept free of Android types for JUnit. */
object CutoutGeometry {
  /** Fast video segmentation uses at most 256 pixels on the long side of the selected area. */
  fun segmentInputSize(w: Int, h: Int, fast: Boolean): Pair<Int, Int> {
    val longSide = maxOf(w, h)
    if (!fast || longSide <= 256) return w to h
    return (w * 256f / longSide).roundToInt().coerceAtLeast(1) to
      (h * 256f / longSide).roundToInt().coerceAtLeast(1)
  }

  /** Normalized (0..1) box around the visible subject. */
  data class SubjectBounds(val x: Float, val y: Float, val width: Float, val height: Float)

  /** Pixel box (left, top, width, height) inside a frame. */
  data class PixelBox(val left: Int, val top: Int, val width: Int, val height: Int)

  /** Share of the crop's size added on each side before a video frame is cut out. */
  const val SEGMENT_MARGIN = 0.04f

  /**
   * Part of a [frameW]×[frameH] video frame that "Freistellen" hands to ML Kit: the user's crop
   * ([cropX]..[cropW] normalized) plus a small margin. Cutting out only this part keeps the
   * segmenter on the sticker's subject instead of the app around it in a screen recording.
   * Null when the crop covers (almost) the whole frame, so the whole frame is used.
   */
  fun segmentBox(frameW: Int, frameH: Int, cropX: Float, cropY: Float, cropW: Float, cropH: Float): PixelBox? {
    if (frameW <= 0 || frameH <= 0 || cropW <= 0f || cropH <= 0f) return null
    if (cropW >= 0.97f && cropH >= 0.97f) return null
    val mx = cropW * SEGMENT_MARGIN
    val my = cropH * SEGMENT_MARGIN
    val l = ((cropX - mx) * frameW).roundToInt().coerceIn(0, frameW - 1)
    val t = ((cropY - my) * frameH).roundToInt().coerceIn(0, frameH - 1)
    val r = ((cropX + cropW + mx) * frameW).roundToInt().coerceIn(l + 1, frameW)
    val b = ((cropY + cropH + my) * frameH).roundToInt().coerceIn(t + 1, frameH)
    if (r - l < 16 || b - t < 16) return null
    return PixelBox(l, t, r - l, b - t)
  }

  /** Pixels with alpha at or below this count as background. */
  const val ALPHA_THRESHOLD = 24

  /** Largest outline around a cut-out, in px on the 512 canvas. */
  const val MAX_OUTLINE_PX = 24

  /**
   * Outline radius on the 512 canvas: the "Kontur" value of "Freistellen" in px, which the app
   * sends as `borderWidthPx` with a cut-out (0..24).
   */
  fun outlineRadius(borderWidthPx: Int): Float = borderWidthPx.coerceIn(0, MAX_OUTLINE_PX).toFloat()

  /** Bounds of all pixels whose alpha is above [ALPHA_THRESHOLD]; null when none. */
  fun alphaBounds(argb: IntArray, width: Int, height: Int): SubjectBounds? {
    if (width <= 0 || height <= 0 || argb.size < width * height) return null
    var minX = width
    var minY = height
    var maxX = -1
    var maxY = -1
    for (y in 0 until height) {
      val row = y * width
      for (x in 0 until width) {
        if ((argb[row + x] ushr 24) > ALPHA_THRESHOLD) {
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    }
    if (maxX < 0) return null
    return SubjectBounds(
      x = minX.toFloat() / width,
      y = minY.toFloat() / height,
      width = (maxX - minX + 1).toFloat() / width,
      height = (maxY - minY + 1).toFloat() / height
    )
  }

  /**
   * One brush stroke of the cut-out correction. [points] are x,y pairs normalized to the
   * image (0..1); [radius] is normalized to the image's longer side. [mode]: "line" (a brush
   * line), "area" (the closed ring is filled) or "subject" (inside the ring only the subject).
   */
  class BrushStroke(
    val erase: Boolean,
    val radius: Float,
    val points: FloatArray,
    val mode: String = MODE_LINE
  )

  const val MODE_LINE = "line"
  const val MODE_AREA = "area"
  const val MODE_SUBJECT = "subject"

  /** Pixel box around a ring's points ([px] in pixels), grown by [margin] px, clamped; null below 3 points. */
  fun ringBox(px: FloatArray, width: Int, height: Int, margin: Int = 4): IntArray? {
    if (px.size < 6 || width <= 0 || height <= 0) return null
    var minX = Float.MAX_VALUE
    var minY = Float.MAX_VALUE
    var maxX = -Float.MAX_VALUE
    var maxY = -Float.MAX_VALUE
    var i = 0
    while (i + 1 < px.size) {
      minX = min(minX, px[i])
      maxX = max(maxX, px[i])
      minY = min(minY, px[i + 1])
      maxY = max(maxY, px[i + 1])
      i += 2
    }
    val left = max(0, minX.toInt() - margin)
    val top = max(0, minY.toInt() - margin)
    val right = min(width, maxX.toInt() + margin + 1)
    val bottom = min(height, maxY.toInt() + margin + 1)
    if (right - left < 2 || bottom - top < 2) return null
    return intArrayOf(left, top, right, bottom)
  }

  /** Converts a stroke's normalized points to pixels of a [width]×[height] image. */
  fun strokePixels(points: FloatArray, width: Int, height: Int): FloatArray =
    FloatArray(points.size - points.size % 2) { i ->
      if (i % 2 == 0) points[i] * width else points[i] * height
    }

  /** Stroke width in pixels (diameter) for a normalized [radius]; at least 1 px. */
  fun strokeWidthPx(radius: Float, width: Int, height: Int): Float =
    max(1f, radius * 2f * max(width, height))

  /** Grows [b] by [margin] of its larger side on every edge, clamped to the image. */
  fun padded(b: SubjectBounds, margin: Float = 0.06f): SubjectBounds {
    val pad = max(b.width, b.height) * margin
    val left = max(0f, b.x - pad)
    val top = max(0f, b.y - pad)
    val right = min(1f, b.x + b.width + pad)
    val bottom = min(1f, b.y + b.height + pad)
    return SubjectBounds(left, top, right - left, bottom - top)
  }
}
