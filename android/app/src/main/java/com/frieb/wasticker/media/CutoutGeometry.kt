package com.frieb.wasticker.media

import kotlin.math.max
import kotlin.math.min

/** Pure helpers for "Freistellen" (subject cut-out), kept free of Android types for JUnit. */
object CutoutGeometry {

  /** Normalized (0..1) box around the visible subject. */
  data class SubjectBounds(val x: Float, val y: Float, val width: Float, val height: Float)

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
   * image (0..1); [radius] is normalized to the image's longer side.
   */
  class BrushStroke(val erase: Boolean, val radius: Float, val points: FloatArray)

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
