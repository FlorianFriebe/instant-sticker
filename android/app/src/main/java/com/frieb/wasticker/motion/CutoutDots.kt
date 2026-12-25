/** Maths of the "Punkte" animation: the background dissolves into dots, outwards from the cut-out subject. */
package com.frieb.wasticker.motion

import kotlin.math.hypot
import kotlin.math.max

/** Pure. Lengths are shares of the picture's longer side, [forEach] times are 0..1 of [DURATION_MS]. */
object CutoutDots {
  const val DURATION_MS = 1300L

  /** Distance between two dots. */
  const val CELL = 0.034f

  /** Dots this big (share of a cell) overlap so far that no gap is left. */
  const val FULL = 0.75f

  private const val START = 0.1f
  private const val SHRINK = 0.32f
  private const val WAVE = 0.45f
  private const val REACH = 1.1f
  private const val GONE = 0.02f

  /** Size 0..1 of a dot at [distance] from the subject's centre at moment [t]. */
  fun size(t: Float, distance: Float): Float {
    val from = START + (distance / REACH).coerceAtMost(1f) * WAVE
    val p = ((t - from) / SHRINK).coerceIn(0f, 1f)
    val rest = 1f - p
    return rest * rest * rest
  }

  /** True while no dot has begun to shrink: the picture still covers everything. */
  fun covers(t: Float): Boolean = t <= START

  /** Calls [draw] with x, y and radius of every visible dot of a [width]×[height] picture around ([cx], [cy]). */
  inline fun forEach(
    t: Float,
    width: Float,
    height: Float,
    cx: Float,
    cy: Float,
    draw: (x: Float, y: Float, radius: Float) -> Unit
  ) {
    val long = max(width, height)
    val cell = long * CELL
    var y = cell / 2
    while (y < height + cell / 2) {
      var x = cell / 2
      while (x < width + cell / 2) {
        val size = size(t, hypot(x - cx, y - cy) / long)
        if (visible(size)) draw(x, y, size * cell * FULL)
        x += cell
      }
      y += cell
    }
  }

  fun visible(size: Float): Boolean = size > GONE
}
