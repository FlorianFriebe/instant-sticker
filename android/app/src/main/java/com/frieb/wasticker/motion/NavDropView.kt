/** Draws the bottom nav's marker as a smooth drop and shows its children (the white labels) only inside it. */
package com.frieb.wasticker.motion

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.os.SystemClock
import android.view.ViewGroup
import android.view.ViewTreeObserver
import kotlin.math.abs
import kotlin.math.min

/**
 * Draws the bottom nav's drop with the dark labels inside it.
 * The first child is an invisible probe: Reanimated moves it without a layout pass, [PROBE_DP] to the right for a
 * whole tab. Its `translationX` is the marker's position. The view is [OUTSET_DP] larger than the dock on all sides.
 */
class NavDropView(context: Context) : ViewGroup(context), ViewTreeObserver.OnPreDrawListener {
  private val density = resources.displayMetrics.density
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
  private val body = Path()
  private val bodyPx = Path()
  private val toPx = Matrix().apply { setScale(density, density) }
  private val end = RectF()
  private var fillColor = Color.TRANSPARENT

  /** x and width of the left tab, x and width of the right tab (dp inside the row), width of the row, tab height. */
  private var layout = FloatArray(0)
  private var drop: NavDrop? = null
  private var drawnAt = 0L

  /** "Animationen entfernen": only the round pill, no stretching. */
  var still = false
    set(value) {
      field = value
      invalidate()
    }

  fun setFill(color: Int) {
    fillColor = color
    invalidate()
  }

  fun setTabs(values: FloatArray) {
    layout = values
    measureDrop()
  }

  private fun position(): Float = (getChildAt(0)?.translationX ?: 0f) / (PROBE_DP * density)

  private fun measureDrop() {
    val ready = layout.size == LAYOUT_VALUES && width > 0 && height > 0
    drop = if (ready) {
      val dockWidth = width / density - 2 * OUTSET_DP
      val row = (dockWidth - layout[4]) / 2
      val slots = NavDropSlots(
        row + layout[0],
        layout[1],
        row + layout[2],
        layout[3],
        layout[5] / 2,
      )
      NavDrop(slots).apply { jumpTo(position()) }
    } else {
      null
    }
    invalidate()
  }

  // React Native places the children itself.
  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) = Unit

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    measureDrop()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    viewTreeObserver.addOnPreDrawListener(this)
  }

  override fun onDetachedFromWindow() {
    viewTreeObserver.removeOnPreDrawListener(this)
    super.onDetachedFromWindow()
  }

  /** Moving the probe does not redraw this view by itself. */
  override fun onPreDraw(): Boolean {
    val shown = drop
    if (shown != null && position().coerceIn(0f, 1f) != shown.position) invalidate()
    return true
  }

  override fun dispatchDraw(canvas: Canvas) {
    val shape = drop ?: return
    val now = SystemClock.uptimeMillis()
    // A leap is a placement (the app opened the tab out of sight), not a movement.
    if (still || abs(position() - shape.position) > LEAP) {
      shape.jumpTo(position())
    } else {
      // After a pause the first frame counts as a normal one, not as a long gap.
      val since = (now - drawnAt) / 1000f
      shape.advance(position(), if (since > LONG_GAP) FRAME else min(since, MAX_FRAME))
    }
    drawnAt = now

    val saved = canvas.save()
    canvas.scale(density, density)
    canvas.translate(OUTSET_DP, OUTSET_DP)
    buildBody(shape)
    paint.color = fillColor
    canvas.drawPath(body, paint)
    canvas.restoreToCount(saved)

    body.offset(OUTSET_DP, OUTSET_DP, bodyPx)
    bodyPx.transform(toPx)
    val clipped = canvas.save()
    canvas.clipPath(bodyPx)
    super.dispatchDraw(canvas)
    canvas.restoreToCount(clipped)
    if (!still && !shape.settled) postInvalidateOnAnimation()
  }

  private fun buildBody(drop: NavDrop) {
    val middle = (height / density) / 2 - OUTSET_DP
    val shape = drop.shape()
    body.rewind()
    if (still || drop.resting) {
      val radius = layout[5] / 2
      body.addRoundRect(shape.left, middle - radius, shape.right, middle + radius, radius, radius, Path.Direction.CW)
      return
    }
    // Left end, upper side, right end, lower side.
    roundEnd(shape.from, middle, shape.leftRadius, 90f)
    for (n in 1 until SIDE_STEPS) side(shape, n, middle, -1)
    roundEnd(shape.to, middle, shape.rightRadius, 270f)
    for (n in SIDE_STEPS - 1 downTo 1) side(shape, n, middle, 1)
    body.close()
  }

  private fun roundEnd(x: Float, y: Float, radius: Float, from: Float) {
    end.set(x - radius, y - radius, x + radius, y + radius)
    body.arcTo(end, from, 180f)
  }

  private fun side(shape: NavDropShape, step: Int, middle: Float, sign: Int) {
    val t = step.toFloat() / SIDE_STEPS
    body.lineTo(shape.from + (shape.to - shape.from) * t, middle + sign * shape.halfHeight(t))
  }

  companion object {
    /** Same as `NAV_DROP_OUTSET` and `NAV_DROP_PROBE` in `src/components/NavDrop/navDropMath.ts`. */
    const val OUTSET_DP = 8f
    const val PROBE_DP = 100f
    private const val LAYOUT_VALUES = 6
    private const val SIDE_STEPS = 48
    private const val FRAME = 1 / 60f
    private const val MAX_FRAME = 0.04f
    private const val LEAP = 0.6f
    private const val LONG_GAP = 0.2f
  }
}
