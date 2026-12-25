/** Draws the dot matrix behind the sticker while it is being made, frame by frame without React. */
package com.frieb.wasticker.motion

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.os.SystemClock
import android.view.View
import kotlin.math.min

class DotWaveView(context: Context) : View(context) {
  private val density = resources.displayMetrics.density
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
  private var wave: DotWave? = null
  private var filledColor = Color.TRANSPARENT
  private var restColor = Color.TRANSPARENT
  private var startedAt = 0L
  private var endedAt = 0L
  private var drawnAt = 0L
  private var target = 0f
  private var shown = 0f

  /** x, y and side of the sticker, lower edge of the header, upper edge of the card (dp). */
  private var layout = FloatArray(0)

  /** "Animationen entfernen": the wave stands still and only the level rises. */
  var still = false
    set(value) {
      field = value
      invalidate()
    }

  fun setLayout(values: FloatArray) {
    layout = values
    measureWave()
  }

  fun setColors(filled: Int, rest: Int) {
    filledColor = filled
    restColor = rest
    invalidate()
  }

  fun setLevel(level: Float) {
    target = level.coerceIn(0f, 1f)
    invalidate()
  }

  /** True once the sticker is finished: the second ring clears the dots. */
  fun setClearing(clearing: Boolean) {
    endedAt = if (clearing) SystemClock.uptimeMillis() else 0L
    invalidate()
  }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    measureWave()
  }

  private fun measureWave() {
    val ready = layout.size == LAYOUT_VALUES && width > 0 && height > 0
    wave = if (ready) {
      DotWave(
        DotWaveArea(width / density, height / density, layout[0], layout[1], layout[2], layout[3], layout[4]),
      )
    } else {
      null
    }
    invalidate()
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    val dots = wave ?: return
    val now = SystemClock.uptimeMillis()
    if (startedAt == 0L) startedAt = now
    val frameSeconds = if (drawnAt == 0L) 0f else min(MAX_FRAME, (now - drawnAt) / 1000f)
    drawnAt = now
    shown = if (still) target else DotWave.follow(shown, target, frameSeconds)

    val sinceEnd = if (endedAt == 0L) null else (now - endedAt) / 1000f
    if (sinceEnd != null && (still || sinceEnd > DotWave.CLEAR_SECONDS)) return
    val moment = if (still) {
      DotWaveMoment(DotWave.CLOCK_START, SETTLED, null, shown)
    } else {
      val sinceStart = (now - startedAt) / 1000f
      DotWaveMoment(DotWave.CLOCK_START + sinceStart, sinceStart, sinceEnd, shown)
    }
    val saved = canvas.save()
    canvas.scale(density, density)
    dots.forEachDot(moment) { x, y, radius, alpha, filled ->
      paint.color = if (filled) filledColor else restColor
      paint.alpha = (alpha * 255).toInt()
      canvas.drawCircle(x, y, radius, paint)
    }
    canvas.restoreToCount(saved)
    if (!still) postInvalidateOnAnimation()
  }

  private companion object {
    const val LAYOUT_VALUES = 5
    const val MAX_FRAME = 0.05f

    /** Seconds after the start when the first ring is long gone. */
    const val SETTLED = 9f
  }
}
