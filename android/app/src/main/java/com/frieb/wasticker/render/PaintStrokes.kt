package com.frieb.wasticker.render

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import kotlin.math.roundToInt
import kotlin.math.sqrt

/**
 * One "Malen" line: [points] are x,y pairs normalized to the source image,
 * [width] is normalized to the image's long side. [opacity] 0..1 draws the whole line
 * see-through ("Marker", #278).
 */
data class PaintStroke(
  val color: Int,
  val width: Float,
  val points: FloatArray,
  val opacity: Float = 1f,
  val smooth: Boolean = false
)

/**
 * A drawn line as a layer (#307): [points] are x,y pairs relative to the layer's box as drawn
 * (its `stretch`), [width] is a share of the crop's long side at that size.
 */
data class LineShape(
  val color: Int,
  val width: Float,
  val points: FloatArray,
  val opacity: Float = 1f,
  val smooth: Boolean = false,
  val shape: String? = null
)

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

  /**
   * A line layer inside the sticker area [rect]: its points placed in the item's box, turned by
   * its rotation and mirrored, the width growing with the box (#310). [scale] and [alpha] come
   * from the text effect, as for picture layers.
   */
  fun drawLineLayer(
    canvas: Canvas,
    rect: RectF,
    item: MemeTextItem,
    line: LineShape,
    scale: Float = 1f,
    rotation: Float = 0f,
    alpha: Float = 1f,
  ) {
    if ((line.points.size < 2 && line.shape == null) || alpha <= 0f) return
    val box = item.box.clamped()
    val cx = rect.left + rect.width() * box.x
    val cy = rect.top + rect.height() * box.y
    val bw = rect.width() * box.w
    val bh = rect.height() * box.h
    val stretch = item.stretchScale()
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeCap = Paint.Cap.ROUND
      strokeJoin = Paint.Join.ROUND
      color = strokeColor(line.color, line.opacity * alpha)
      strokeWidth =
        if (line.shape !=
          null
        ) {
          line.width * maxOf(rect.width(), rect.height())
        } else {
          layerLineWidth(line.width, rect.width(), rect.height(), stretch.w, stretch.h)
        }
      if (line.shape == "rect") strokeJoin = Paint.Join.MITER
    }
    val path = Path()
    val bounds = RectF(cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2)
    when (line.shape) {
      "rect" -> path.addRect(bounds, Path.Direction.CW)
      "circle" -> path.addOval(bounds, Path.Direction.CW)
      else -> {
        val points = FloatArray(line.points.size) { i ->
          val v = line.points[i]
          if (i % 2 == 0) {
            cx + ((if (item.flipX) 1f - v else v) - 0.5f) * bw
          } else {
            cy + ((if (item.flipY) 1f - v else v) - 0.5f) * bh
          }
        }
        appendPoints(path, points, line.smooth)
      }
    }
    val save = canvas.save()
    canvas.rotate(item.rotation + rotation, cx, cy)
    canvas.scale(scale, scale, cx, cy)
    canvas.drawPath(path, paint)
    canvas.restoreToCount(save)
  }

  /** Width of a line layer in px: share of the long side, grown with the box (geometric mean). */
  fun layerLineWidth(width: Float, rectW: Float, rectH: Float, scaleW: Float, scaleH: Float): Float =
    width * maxOf(rectW, rectH) * sqrt((scaleW * scaleH).coerceAtLeast(1e-6f))

  private fun appendPoints(path: Path, points: FloatArray, smooth: Boolean) {
    if (points.size < 2) return
    path.moveTo(points[0], points[1])
    if (points.size == 2) path.lineTo(points[0] + DOT_LENGTH, points[1])
    var i = 2
    while (i + 1 < points.size) {
      if (smooth && i + 3 < points.size) {
        val midpoint = strokeMidpoint(points, i)
        path.quadTo(points[i], points[i + 1], midpoint.first, midpoint.second)
      } else {
        path.lineTo(points[i], points[i + 1])
      }
      i += 2
    }
  }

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
      val points = FloatArray(s.points.size) { i ->
        if (i % 2 == 0) {
          mapCoord(s.points[i], srcW, src.left, src.right, dst.left, dst.width())
        } else {
          mapCoord(s.points[i], srcH, src.top, src.bottom, dst.top, dst.height())
        }
      }
      appendPoints(path, points, s.smooth)
      canvas.drawPath(path, paint)
    }
  }
}

/** Midpoint of successive curve controls, matching the editor's smoothPath. */
internal fun strokeMidpoint(points: FloatArray, index: Int): Pair<Float, Float> =
  (points[index] + points[index + 2]) / 2 to (points[index + 1] + points[index + 3]) / 2
