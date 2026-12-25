package com.frieb.wasticker.media

import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** Pure helpers for "Freistellen" (subject cut-out), kept free of Android types for JUnit. */
object CutoutGeometry {
  /** Longest side the recognition gets; more only costs memory, its own mask is much coarser. */
  const val SEGMENT_SIDE = 1024
  private const val SEGMENT_SIDE_FAST = 256

  /** Size of the picture handed to the recognition: at most [SEGMENT_SIDE], for fast videos 256 pixels long. */
  fun segmentInputSize(w: Int, h: Int, fast: Boolean): Pair<Int, Int> {
    val longSide = maxOf(w, h)
    val most = if (fast) SEGMENT_SIDE_FAST else SEGMENT_SIDE
    if (longSide <= most) return w to h
    return (w * most.toFloat() / longSide).roundToInt().coerceAtLeast(1) to
      (h * most.toFloat() / longSide).roundToInt().coerceAtLeast(1)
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

  /** Bounds of all pixels whose alpha is above [threshold]; null when none. */
  fun alphaBounds(argb: IntArray, width: Int, height: Int, threshold: Int = ALPHA_THRESHOLD): SubjectBounds? {
    if (width <= 0 || height <= 0 || argb.size < width * height) return null
    var minX = width
    var minY = height
    var maxX = -1
    var maxY = -1
    for (y in 0 until height) {
      val row = y * width
      for (x in 0 until width) {
        if ((argb[row + x] ushr 24) > threshold) {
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

  /** Normalized box around a ring's [points] with a little room, clamped to the picture. */
  fun ringBounds(points: FloatArray, margin: Float = 0.005f): SubjectBounds {
    val xs = points.filterIndexed { i, _ -> i % 2 == 0 }
    val ys = points.filterIndexed { i, _ -> i % 2 == 1 }
    val left = ((xs.minOrNull() ?: 0f) - margin).coerceIn(0f, 1f)
    val top = ((ys.minOrNull() ?: 0f) - margin).coerceIn(0f, 1f)
    val right = ((xs.maxOrNull() ?: 0f) + margin).coerceIn(left, 1f)
    val bottom = ((ys.maxOrNull() ?: 0f) + margin).coerceIn(top, 1f)
    return SubjectBounds(left, top, right - left, bottom - top)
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
