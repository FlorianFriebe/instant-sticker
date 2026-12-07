package com.frieb.wasticker.system

import android.graphics.Rect
import android.os.Build
import android.view.View
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Turns off Android's edge back gesture in one horizontal band of the screen, so
 * a control near the left or right edge (the trim handles) gets the finger
 * instead of the system. Both edges are covered: the band spans the full width.
 */
object BackGestureGuard {
  /** Android honours at most 200 dp of excluded height per edge. */
  const val MAX_HEIGHT_DP = 200.0

  /**
   * Band [top, bottom) in decor-view pixels, or null to clear.
   * `topDp` is in the coordinates of React Native's measureInWindow, which
   * start at the top of the window's visible frame (`frameTopPx` on screen).
   */
  fun band(
    topDp: Double,
    heightDp: Double,
    density: Float,
    frameTopPx: Int,
    decorTopPx: Int,
  ): IntArray? {
    if (heightDp <= 0.0 || density <= 0f) return null
    val height = (min(heightDp, MAX_HEIGHT_DP) * density).roundToInt()
    val top = (topDp * density).roundToInt() + frameTopPx - decorTopPx
    return intArrayOf(top, top + height)
  }

  fun apply(
    view: View,
    topDp: Double,
    heightDp: Double,
  ) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
    val frame = Rect()
    view.getWindowVisibleDisplayFrame(frame)
    val onScreen = IntArray(2)
    view.getLocationOnScreen(onScreen)
    val b = band(topDp, heightDp, view.resources.displayMetrics.density, frame.top, onScreen[1])
    view.systemGestureExclusionRects = if (b == null) emptyList() else listOf(Rect(0, b[0], view.width, b[1]))
  }
}
