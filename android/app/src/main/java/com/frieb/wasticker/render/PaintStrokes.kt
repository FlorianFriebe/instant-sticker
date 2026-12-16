package com.frieb.wasticker.render

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import kotlin.math.roundToInt

/**
 * One "Malen" line: [points] are x,y pairs normalized to the source image,
 * [width] is normalized to the image's long side. [opacity] 0..1 draws the whole line
 * see-through ("Marker", #278).
 */
data class PaintStroke(val color: Int, val width: Float, val points: FloatArray, val opacity: Float = 1f)

/** Draws "Malen" lines onto the sticker the way the editor shows them. */
object PaintStrokes {
  private const val DOT_LENGTH = 0.1f

  /** Maps a normalized image x to the sticker canvas: source crop [srcLeft, srcRight) → [dstLeft, dstRight). */
  fun mapCoord(norm: Float, srcSize: Int, srcStart: Int, srcEnd: Int, dstStart: Float, dstSize: Float): Float {
    val span = (srcEnd - srcStart).coerceAtLeast(1)
    return dstStart + (norm * srcSize - srcStart) / span * dstSize
  }

  /** Colour of a line with its [opacity] folded into the alpha (the whole path, so overlaps stay even). */
  fun strokeColor(color: Int, opacity: Float): Int {
    val a = (Color.alpha(color) * opacity.coerceIn(0f, 1f)).roundToInt()
    return (color and 0x00FFFFFF) or (a shl 24)
  }

  /** Line width on the sticker canvas. */
  fun strokeWidth(width: Float, srcW: Int, srcH: Int, srcSpanX: Int, dstWidth: Float): Float =
    width * maxOf(srcW, srcH) * dstWidth / srcSpanX.coerceAtLeast(1)

  fun draw(
    canvas: Canvas,
    strokes: List<PaintStroke>,
    srcW: Int,
    srcH: Int,
    src: Rect,
    dst: RectF
  ) {
    if (strokes.isEmpty()) return
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeCap = Paint.Cap.ROUND
      strokeJoin = Paint.Join.ROUND
    }
    for (s in strokes) {
      if (s.points.size < 2) continue
      paint.color = strokeColor(s.color, s.opacity)
      paint.strokeWidth = strokeWidth(s.width, srcW, srcH, src.width(), dst.width())
      val path = Path()
      var i = 0
      while (i + 1 < s.points.size) {
        val x = mapCoord(s.points[i], srcW, src.left, src.right, dst.left, dst.width())
        val y = mapCoord(s.points[i + 1], srcH, src.top, src.bottom, dst.top, dst.height())
        if (i == 0) {
          path.moveTo(x, y)
          // A tap (one point) is drawn as a dot.
          if (s.points.size == 2) path.lineTo(x + DOT_LENGTH, y)
        } else {
          path.lineTo(x, y)
        }
        i += 2
      }
      canvas.drawPath(path, paint)
    }
  }
}
