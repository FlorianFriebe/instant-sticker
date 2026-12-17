/** Draws the four frame border kinds with deterministic geometry for every animation frame. */
package com.frieb.wasticker.render

import android.graphics.Canvas
import android.graphics.DashPathEffect
import android.graphics.DiscretePathEffect
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF

internal object FrameBorder {
  fun draw(
    canvas: Canvas,
    picture: RectF,
    radius: Float,
    width: Float,
    color: Int,
    kind: String,
    gap: Float,
    cornerRadii: List<Float>? = null
  ) {
    val outset = if (gap > 0f || kind != "smooth") gap + width / 2f else 0f
    val rect = RectF(picture).apply { inset(-outset, -outset) }
    val rounded = if (radius > 0.5f || outset > 0f) radius + outset else 0f
    val path = roundedPicturePath(rect, rounded, cornerRadii?.map { it + outset })
    drawPath(canvas, path, width, color, kind)
  }

  fun drawPath(canvas: Canvas, path: Path, width: Float, color: Int, kind: String) {
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = width
      strokeJoin = Paint.Join.ROUND
      strokeCap = Paint.Cap.ROUND
      this.color = color
    }
    when (kind) {
      "dash" -> paint.pathEffect = DashPathEffect(floatArrayOf(width * 1.6f, width * 2.6f), 0f)
      "dot" -> paint.pathEffect = DashPathEffect(floatArrayOf(0.01f, width * 2f), 0f)
      "scribble" -> {
        paint.strokeWidth = width * 0.45f
        paint.pathEffect = DiscretePathEffect(width * 1.4f, width * 0.22f)
        canvas.save()
        canvas.translate(width * 0.2f, -width * 0.2f)
        canvas.drawPath(path, paint)
        canvas.restore()
        canvas.save()
        canvas.translate(-width * 0.2f, width * 0.2f)
        canvas.drawPath(path, paint)
        canvas.restore()
        return
      }
    }
    canvas.drawPath(path, paint)
  }
}
