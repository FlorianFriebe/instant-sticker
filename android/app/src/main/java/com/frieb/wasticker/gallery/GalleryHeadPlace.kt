/** Where the gallery's filter row stands: it scrolls with the pictures, but keeps its place while two fingers zoom. */
package com.frieb.wasticker.gallery

import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.min

/**
 * Place of the gallery's filter row: it scrolls with the pictures, but stands still while two fingers zoom.
 * Every zoom step moves the pictures to another scroll position, and the row must not follow those jumps: from
 * [hold] until [release] it is either fully there or fully gone. All values in px.
 */
class GalleryHeadPlace {
  /** How far the row is pushed up: 0 = fully there, its height = gone. */
  var shift = 0f
    private set

  /** True while the row still glides to its place, so another frame is needed. */
  var gliding = false
    private set

  private var held = false
  private var open = false
  private var lastScrolled = 0
  private var lastHeight = 0

  /** The zoom starts: a row of which any part shows stays. [visibleTop] is what the header covers of it. */
  fun hold(visibleTop: Int) {
    held = true
    open = shift < lastHeight - visibleTop
  }

  /** From here on the row scrolls with the pictures again, starting where it stands. */
  fun release() {
    held = false
    gliding = false
  }

  /**
   * The next frame. [scrolled]: distance of the pictures from their very top. [height]: of the whole row.
   * [openShift]: largest shift at which the filters are still fully in view (cards may lie above them).
   */
  fun update(
    scrolled: Int,
    height: Int,
    openShift: Int,
    elapsedMs: Long,
    animate: Boolean,
  ): Float {
    val full = height.toFloat()
    if (height != lastHeight) {
      // Cards came or went: a row that was gone stays gone.
      shift = if (shift >= lastHeight) full else min(shift, full)
      lastHeight = height
    }
    val moved = scrolled - lastScrolled
    lastScrolled = scrolled
    if (!held) {
      // Never further up than the pictures, or an empty strip would show above them.
      shift = min(min(full, shift + moved.coerceAtLeast(0)), scrolled.toFloat())
      return shift
    }
    // Zoomed out to the very top: the row belongs there again.
    if (scrolled < height) open = true
    val target = if (open) min(shift, min(openShift, scrolled).toFloat()) else full
    val left = target - shift
    gliding = animate && abs(left) > 0.5f
    shift = if (gliding) shift + left * (1f - exp(-elapsedMs / GLIDE_MS)) else target
    return shift
  }

  private companion object {
    /** Time constant of the glide: about 200 ms until it stands. */
    const val GLIDE_MS = 50f
  }
}
