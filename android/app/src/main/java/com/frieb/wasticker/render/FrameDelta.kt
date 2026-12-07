package com.frieb.wasticker.render

/**
 * "Nur bewegte Stellen": the part of an animated sticker frame that changed since the frames
 * before, so the animated WebP stores just that rectangle and keeps the rest of the picture.
 * Pure Kotlin (pixels as ARGB ints), covered by JUnit.
 */
internal object FrameDelta {

  /** Colour difference per channel that still counts as unchanged (video noise). */
  const val TOLERANCE = 8

  /** A rectangle on the sticker; [x] and [y] are even (the WebP container stores them halved). */
  data class Box(val x: Int, val y: Int, val width: Int, val height: Int)

  /**
   * The box around every pixel of [current] that differs from [shown] (what the sticker shows
   * so far), widened to even x/y. Null [shown] = the whole frame. Nothing changed = a 2×2 box.
   */
  fun changedBox(shown: IntArray?, current: IntArray, width: Int, height: Int, tolerance: Int = TOLERANCE): Box {
    if (shown == null) return Box(0, 0, width, height)
    var minX = width
    var minY = height
    var maxX = -1
    var maxY = -1
    for (y in 0 until height) {
      val row = y * width
      for (x in 0 until width) {
        if (differs(shown[row + x], current[row + x], tolerance)) {
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    }
    if (maxX < 0) return Box(0, 0, minOf(2, width), minOf(2, height))
    val x0 = minX and 1.inv()
    val y0 = minY and 1.inv()
    return Box(x0, y0, maxX - x0 + 1, maxY - y0 + 1)
  }

  /** Copies the pixels of [box] from [current] into [shown] (the sticker now shows them). */
  fun apply(shown: IntArray, current: IntArray, width: Int, box: Box) {
    for (y in box.y until box.y + box.height) {
      System.arraycopy(current, y * width + box.x, shown, y * width + box.x, box.width)
    }
  }

  private fun differs(a: Int, b: Int, tol: Int): Boolean {
    if (a == b) return false
    return channel(a, b, 24) > tol || channel(a, b, 16) > tol || channel(a, b, 8) > tol || channel(a, b, 0) > tol
  }

  private fun channel(a: Int, b: Int, shift: Int): Int {
    val d = ((a ushr shift) and 0xFF) - ((b ushr shift) and 0xFF)
    return if (d < 0) -d else d
  }
}
