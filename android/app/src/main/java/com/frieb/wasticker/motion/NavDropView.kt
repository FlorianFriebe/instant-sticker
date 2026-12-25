/** Draws the bottom nav's marker as a magnetic drop and shows its children (the white labels) only inside it. */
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
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

/**
 * Draws the bottom nav's drop with its white labels and the wave through the dock.
 * The first child is an invisible probe: Reanimated moves it without a layout pass, [PROBE_DP] to the right for a
 * whole tab. Its `translationX` is the marker's position. The view is [OUTSET_DP] larger than the dock on all sides.
 */
class NavDropView(context: Context) : ViewGroup(context), ViewTreeObserver.OnPreDrawListener {
  private val density = resources.displayMetrics.density
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
  private val body = Path()
  private val bodyPx = Path()
  private val edge = Path()
  private val dock = Path()
  private val toPx = Matrix().apply { setScale(density, density) }
  private val box = RectF()
  private var fillColor = Color.TRANSPARENT
  private var dockColor = Color.TRANSPARENT
  private var borderColor = Color.TRANSPARENT

  /** x and width of the left tab, x and width of the right tab (dp inside the row), width of the row, tab height. */
  private var layout = FloatArray(0)
  private var drop: NavDrop? = null
  private var drawnAt = 0L

  /** "Animationen entfernen": only the round pill, no spikes and no waves. */
  var still = false
    set(value) {
      field = value
      invalidate()
    }

  var reaching = false
    set(value) {
      field = value
      invalidate()
    }

  fun setFill(color: Int) {
    fillColor = color
    invalidate()
  }

  fun setDock(color: Int) {
    dockColor = color
    invalidate()
  }

  fun setBorder(color: Int) {
    borderColor = color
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
        dockWidth,
        height / density - 2 * OUTSET_DP,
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
      shape.reaching = reaching
      shape.advance(position(), if (since > LONG_GAP) FRAME else min(since, MAX_FRAME))
    }
    drawnAt = now

    val saved = canvas.save()
    canvas.scale(density, density)
    canvas.translate(OUTSET_DP, OUTSET_DP)
    drawRipples(canvas, shape.ripples)
    buildBody(shape)
    paint.style = Paint.Style.FILL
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

  private fun buildBody(shape: NavDrop) {
    val middle = (height / density) / 2 - OUTSET_DP
    body.rewind()
    if (still || shape.resting) {
      val (left, right) = shape.ends()
      val radius = layout[5] / 2
      body.addRoundRect(left, middle - radius, right, middle + radius, radius, radius, Path.Direction.CW)
      return
    }
    val half = shape.outline()
    val count = half.size / 2
    if (count < 2) return
    // Upper half to the right, the same points mirrored back; curves through the midpoints keep it soft.
    val total = count * 2
    fun x(n: Int) = half[2 * if (n % total < count) n % total else total - 1 - n % total]
    fun y(n: Int): Float {
      val k = n % total
      return if (k < count) middle - half[2 * k + 1] else middle + half[2 * (total - 1 - k) + 1]
    }
    body.moveTo((x(0) + x(1)) / 2, (y(0) + y(1)) / 2)
    for (n in 1..total) body.quadTo(x(n), y(n), (x(n) + x(n + 1)) / 2, (y(n) + y(n + 1)) / 2)
    body.close()
  }

  /** The rings and the dock's edge, which bulges a little where a ring passes. */
  private fun drawRipples(canvas: Canvas, ripples: NavRipples) {
    if (ripples.rings.isEmpty()) return
    val w = width / density - 2 * OUTSET_DP
    val h = height / density - 2 * OUTSET_DP
    traceEdge(ripples, w, h)

    // Only the bulge outside the dock is painted, the dock itself lies underneath.
    val outer = canvas.save()
    box.set(1f, 1f, w - 1, h - 1)
    dock.rewind()
    dock.addRoundRect(box, h / 2 - 1, h / 2 - 1, Path.Direction.CW)
    canvas.clipOutPath(dock)
    paint.style = Paint.Style.FILL
    paint.color = dockColor
    canvas.drawPath(edge, paint)
    paint.style = Paint.Style.STROKE
    paint.strokeWidth = 1f
    paint.color = borderColor
    canvas.drawPath(edge, paint)
    canvas.restoreToCount(outer)

    val inner = canvas.save()
    canvas.clipPath(edge)
    paint.strokeWidth = RING_WIDTH
    paint.color = Color.WHITE
    for (ring in ripples.rings) {
      paint.alpha = (ring.alpha * 255).toInt()
      canvas.drawCircle(ring.x, h / 2, ring.radius, paint)
    }
    canvas.restoreToCount(inner)
  }

  private fun traceEdge(ripples: NavRipples, w: Float, h: Float) {
    val r = h / 2
    edge.rewind()
    fun point(x: Float, y: Float, nx: Float, ny: Float) {
      val out = ripples.bulge(x, y - r).coerceAtLeast(0f)
      if (edge.isEmpty) edge.moveTo(x + nx * out, y + ny * out) else edge.lineTo(x + nx * out, y + ny * out)
    }
    for (n in 0 until EDGE_STEPS) point(along(r, w - r, n), 0f, 0f, -1f)
    for (n in 0 until EDGE_STEPS) cap(n) { c, s -> point(w - r + s * r, r - c * r, s, -c) }
    for (n in 0 until EDGE_STEPS) point(along(w - r, r, n), h, 0f, 1f)
    for (n in 0 until EDGE_STEPS) cap(n) { c, s -> point(r - s * r, r + c * r, -s, c) }
    edge.close()
  }

  private fun along(from: Float, to: Float, step: Int) = from + (to - from) * step / EDGE_STEPS

  private inline fun cap(step: Int, draw: (Float, Float) -> Unit) {
    val angle = PI.toFloat() * step / EDGE_STEPS
    draw(cos(angle), sin(angle))
  }

  companion object {
    /** Same as `NAV_DROP_OUTSET` and `NAV_DROP_PROBE` in `src/components/NavDrop/navDropMath.ts`. */
    const val OUTSET_DP = 8f
    const val PROBE_DP = 100f
    private const val LAYOUT_VALUES = 6
    private const val RING_WIDTH = 7f
    private const val EDGE_STEPS = 40
    private const val FRAME = 1 / 60f
    private const val MAX_FRAME = 0.04f
    private const val LEAP = 0.6f
    private const val LONG_GAP = 0.2f
  }
}
