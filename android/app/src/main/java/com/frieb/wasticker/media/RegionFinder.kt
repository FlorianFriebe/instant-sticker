package com.frieb.wasticker.media

import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Finds where a GIF or picture sits on a screenshot or screen recording. Pure pixel math on
 * ARGB arrays (no Android types), so it is covered by plain JVM tests (RegionFinderTest).
 *
 * - [motionBoxes]: the areas that move between frames of a recording, the likeliest GIF first.
 * - [growToBackground]: widens a box until every side meets a plain line of screen background,
 *   so a still caption above a GIF stays in.
 * - [tapBox]: the block around a point the user tapped.
 */
object RegionFinder {

  /** Pixel rectangle, right and bottom exclusive. */
  data class Box(val left: Int, val top: Int, val right: Int, val bottom: Int) {
    val width get() = right - left
    val height get() = bottom - top
    fun contains(x: Int, y: Int) = x in left until right && y in top until bottom

    /** At least half of the smaller one lies in the other: both are the same area. */
    fun sameAs(other: Box): Boolean {
      val across = min(right, other.right) - max(left, other.left)
      val down = min(bottom, other.bottom) - max(top, other.top)
      return across > 0 && down > 0 && across * down * 2 >= min(width * height, other.width * other.height)
    }
  }

  /** Channel difference above which a pixel counts as changed between two frames. */
  private const val MOTION_DIFF = 28

  /** Share of a cell's pixels that must change for the cell to count as moving. */
  private const val CELL_ACTIVE = 0.12f

  /** Smaller areas are icons and clocks; bigger ones a scrolling or full-screen video. */
  private const val MIN_AREA = 0.02f
  private const val MAX_AREA = 0.92f

  /** A video at the top of the screen, at least this wide, is what the comments with the GIF belong to. */
  private const val MAIN_TOP = 0.1f
  private const val MAIN_WIDTH = 0.55f

  /** Height of a still, empty band across the whole screen that parts two areas. */
  private const val BAND_HEIGHT = 0.012f

  /** Channel difference within which pixels of a line count as the same background. */
  private const val PLAIN_DIFF = 14

  /** Share of a line that must be background for the line to count as plain. */
  private const val PLAIN_SHARE = 0.97f

  fun colorDist(c1: Int, c2: Int): Int {
    val dr = abs(((c1 shr 16) and 0xFF) - ((c2 shr 16) and 0xFF))
    val dg = abs(((c1 shr 8) and 0xFF) - ((c2 shr 8) and 0xFF))
    val db = abs((c1 and 0xFF) - (c2 and 0xFF))
    return max(dr, max(dg, db))
  }

  /** The likeliest GIF among the [motionBoxes], or null. */
  fun motionBox(frames: List<IntArray>, w: Int, h: Int): Box? = motionBoxes(frames, w, h).firstOrNull()

  /**
   * Bounding boxes of the moving areas across [frames] (same size [w]×[h]), the likeliest GIF first.
   * The video at the top of the screen comes last, however big: the GIF is in the comments below it.
   * Empty when nothing moves or the whole screen moves (scrolling, a full-screen video).
   */
  fun motionBoxes(frames: List<IntArray>, w: Int, h: Int): List<Box> {
    if (frames.size < 2 || w <= 0 || h <= 0) return emptyList()
    val moved = BooleanArray(w * h)
    for (f in 1 until frames.size) {
      val a = frames[f - 1]
      val b = frames[f]
      for (i in 0 until w * h) {
        if (!moved[i] && colorDist(a[i], b[i]) > MOTION_DIFF) moved[i] = true
      }
    }
    val cell = max(4, min(w, h) / 30)
    val cols = (w + cell - 1) / cell
    val rows = (h + cell - 1) / cell
    val active = BooleanArray(cols * rows)
    for (cy in 0 until rows) {
      for (cx in 0 until cols) {
        var count = 0
        var total = 0
        for (y in cy * cell until min(h, (cy + 1) * cell)) {
          for (x in cx * cell until min(w, (cx + 1) * cell)) {
            total++
            if (moved[y * w + x]) count++
          }
        }
        active[cy * cols + cx] = total > 0 && count >= total * CELL_ACTIVE
      }
    }
    val bands = stillBands(moved, frames[frames.size / 2], w, h)
    val boxes = components(active, cols, rows) { upper, lower ->
      bands.any { it.first >= upper * cell && it.last < (lower + 1) * cell }
    }.map { Box(it.left * cell, it.top * cell, min(w, it.right * cell), min(h, it.bottom * cell)) }
    fun share(box: Box) = box.width.toFloat() * box.height / (w.toFloat() * h)
    if (boxes.any { share(it) > MAX_AREA }) return emptyList()
    return boxes.filter { share(it) >= MIN_AREA }
      .sortedWith(
        compareBy<Box> { it.top < h * MAIN_TOP && it.width >= w * MAIN_WIDTH }.thenByDescending {
          it.width *
            it.height
        }
      )
  }

  /** Still rows of one plain colour across the whole screen, like the edge of a comment sheet. */
  private fun stillBands(moved: BooleanArray, px: IntArray, w: Int, h: Int): List<IntRange> {
    val needed = max(3, (h * BAND_HEIGHT).roundToInt())
    val bands = ArrayList<IntRange>()
    var from = -1
    for (y in 0..h) {
      val still = y < h && (0 until w).none { moved[y * w + it] } && isPlainRow(px, w, y, 0, w)
      if (still) {
        if (from < 0) from = y
      } else {
        if (from >= 0 && y - from >= needed) bands.add(from until y)
        from = -1
      }
    }
    return bands
  }

  /**
   * Groups of touching active cells (8 neighbours, one empty cell may bridge a gap, since flat
   * parts inside a GIF don't change), as boxes in cell units. [parted] says whether two rows of
   * cells belong to different areas although they are close.
   */
  private fun components(
    active: BooleanArray,
    cols: Int,
    rows: Int,
    parted: (upper: Int, lower: Int) -> Boolean
  ): List<Box> {
    val label = IntArray(cols * rows) { -1 }
    val found = ArrayList<Box>()
    val queue = IntArray(cols * rows)
    val apart = Array(rows) { y -> BooleanArray(3) { gap -> y + gap < rows && parted(y, y + gap) } }
    for (start in active.indices) {
      if (!active[start] || label[start] >= 0) continue
      var head = 0
      var tail = 0
      queue[tail++] = start
      label[start] = start
      var l = cols
      var t = rows
      var r = 0
      var b = 0
      while (head < tail) {
        val i = queue[head++]
        val x = i % cols
        val y = i / cols
        l = min(l, x)
        t = min(t, y)
        r = max(r, x + 1)
        b = max(b, y + 1)
        for (dy in -2..2) {
          for (dx in -2..2) {
            val nx = x + dx
            val ny = y + dy
            if (nx !in 0 until cols || ny !in 0 until rows) continue
            if (dy != 0 && apart[min(y, ny)][abs(dy)]) continue
            val n = ny * cols + nx
            if (active[n] && label[n] < 0) {
              label[n] = start
              queue[tail++] = n
            }
          }
        }
      }
      if (tail >= 2) found.add(Box(l, t, r, b))
    }
    return found
  }

  /**
   * Flat colour of the row [y] between [x0] and [x1], or null when it has content. With
   * [bg] given, the colour must also be one of those screen backgrounds.
   */
  private fun plainRowColor(px: IntArray, w: Int, y: Int, x0: Int, x1: Int): Int? {
    if (x1 <= x0) return null
    val ref = px[y * w + x0]
    var same = 0
    for (x in x0 until x1) if (colorDist(px[y * w + x], ref) <= PLAIN_DIFF) same++
    return if (same >= (x1 - x0) * PLAIN_SHARE) ref else null
  }

  private fun plainColColor(px: IntArray, w: Int, x: Int, y0: Int, y1: Int): Int? {
    if (y1 <= y0) return null
    val ref = px[y0 * w + x]
    var same = 0
    for (y in y0 until y1) if (colorDist(px[y * w + x], ref) <= PLAIN_DIFF) same++
    return if (same >= (y1 - y0) * PLAIN_SHARE) ref else null
  }

  private fun isBackground(color: Int?, bg: List<Int>): Boolean =
    color != null && (bg.isEmpty() || bg.any { colorDist(it, color) <= PLAIN_DIFF })

  fun isPlainRow(px: IntArray, w: Int, y: Int, x0: Int, x1: Int, bg: List<Int> = emptyList()): Boolean =
    isBackground(plainRowColor(px, w, y, x0, x1), bg)

  fun isPlainCol(px: IntArray, w: Int, x: Int, y0: Int, y1: Int, bg: List<Int> = emptyList()): Boolean =
    isBackground(plainColColor(px, w, x, y0, y1), bg)

  /**
   * Colours of the screen background: those of rows that are flat across the whole width
   * (a sheet, a chat, letterbox bars). Empty when there are none.
   */
  fun backgroundColors(px: IntArray, w: Int, h: Int): List<Int> {
    val out = ArrayList<Int>()
    for (y in 0 until h) {
      val c = plainRowColor(px, w, y, 0, w) ?: continue
      if (out.none { colorDist(it, c) <= PLAIN_DIFF }) out.add(c)
      if (out.size >= 4) break
    }
    return out
  }

  /**
   * Widens [seed] side by side until each side meets [gap] plain lines in a row (screen
   * background) or the image edge. The box ends at the last line with content.
   */
  fun growToBackground(px: IntArray, w: Int, h: Int, seed: Box, gap: Int, bg: List<Int> = emptyList()): Box {
    var l = seed.left.coerceIn(0, w - 1)
    var t = seed.top.coerceIn(0, h - 1)
    var r = seed.right.coerceIn(l + 1, w)
    var b = seed.bottom.coerceIn(t + 1, h)
    val g = max(1, gap)
    repeat(6) {
      val before = Box(l, t, r, b)
      // Up
      var y = t - 1
      var plain = 0
      while (y >= 0 && plain < g) {
        if (isPlainRow(px, w, y, l, r, bg)) {
          plain++
        } else {
          plain = 0
          t = y
        }
        y--
      }
      // Down
      y = b
      plain = 0
      while (y < h && plain < g) {
        if (isPlainRow(px, w, y, l, r, bg)) {
          plain++
        } else {
          plain = 0
          b = y + 1
        }
        y++
      }
      // Left
      var x = l - 1
      plain = 0
      while (x >= 0 && plain < g) {
        if (isPlainCol(px, w, x, t, b, bg)) {
          plain++
        } else {
          plain = 0
          l = x
        }
        x--
      }
      // Right
      x = r
      plain = 0
      while (x < w && plain < g) {
        if (isPlainCol(px, w, x, t, b, bg)) {
          plain++
        } else {
          plain = 0
          r = x + 1
        }
        x++
      }
      if (Box(l, t, r, b) == before) return before
    }
    return Box(l, t, r, b)
  }

  /**
   * The block around a tapped point: starts small at ([tx], [ty]) and grows until it meets
   * screen background on every side. Thin plain stripes inside a picture (white space in a
   * meme) are crossed; the gap between a GIF and the next thing on screen is not.
   */
  fun tapBox(px: IntArray, w: Int, h: Int, tx: Int, ty: Int): Box {
    val x = tx.coerceIn(0, w - 1)
    val y = ty.coerceIn(0, h - 1)
    val r = max(2, (min(w, h) * 0.02f).roundToInt())
    val seed = Box(max(0, x - r), max(0, y - r), min(w, x + r + 1), min(h, y + r + 1))
    val gap = max(2, (min(w, h) * 0.012f).roundToInt())
    return growToBackground(px, w, h, seed, gap, backgroundColors(px, w, h))
  }
}
