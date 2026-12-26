/** One pen stroke of "Freistellen" as the native drawings use it: its shape on the photo and on the mask. */
package com.frieb.wasticker.motion

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import kotlin.math.max

/**
 * Points are normalized to the picture. [ring] = "Umkreisen" (the inside counts), [guess] = "Nur Motiv":
 * what it changes is only known once the phone has looked for the subject. [live] = under the finger now.
 */
class StageStroke(
  val erase: Boolean,
  val radius: Float,
  val points: FloatArray,
  val ring: Boolean,
  val guess: Boolean = false,
  val live: Boolean = false
) {
  fun path(area: RectF): Path = Path().apply {
    var i = 0
    while (i + 1 < points.size) {
      val x = area.left + points[i] * area.width()
      val y = area.top + points[i + 1] * area.height()
      if (i == 0) moveTo(x, y) else lineTo(x, y)
      i += 2
    }
    // A single tap still leaves a round dot.
    if (points.size == 2) rLineTo(0.1f, 0f)
    if (ring) close()
  }

  /** Pen width in pixels of [area]. */
  fun width(area: RectF): Float = max(1f, radius * 2f * max(area.width(), area.height()))

  /** Draws everything the stroke covers; colour, shader and transfer mode come from [paint]. */
  fun fill(canvas: Canvas, area: RectF, paint: Paint) {
    shape(paint, area)
    canvas.drawPath(path(area), paint)
  }

  private fun shape(paint: Paint, area: RectF) {
    paint.style = if (ring) Paint.Style.FILL else Paint.Style.STROKE
    paint.strokeWidth = width(area)
    paint.strokeJoin = Paint.Join.ROUND
    paint.strokeCap = Paint.Cap.ROUND
  }

  /** Same change to the cut-out; whether the finger is still down makes no difference. */
  fun sameShape(other: StageStroke): Boolean =
    erase == other.erase &&
      radius == other.radius &&
      ring == other.ring &&
      guess == other.guess &&
      points.contentEquals(other.points)
}
