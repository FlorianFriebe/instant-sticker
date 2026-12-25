/** Tidies a found subject: drops stray specks and closes pin holes, so the cut-out is one clean shape. */
package com.frieb.wasticker.media

import kotlin.math.max

/**
 * Works on blocks of a few pixels (at most [GRID] per side), so it stays quick on full-size photos.
 * Only the alpha of the picture changes. Pure, testable without Android.
 */
object MaskCleanup {
  private const val GRID = 512

  /** A part smaller than this share of the biggest part is a speck. */
  const val SPECK_SHARE = 0.02f

  /** An enclosed gap smaller than this share of the biggest part is a pin hole; bigger ones are real. */
  const val HOLE_SHARE = 0.001f

  /** Cleans the alpha of [argb] ([width]×[height]) in place; the colours must be those of the photo. */
  fun apply(argb: IntArray, width: Int, height: Int) {
    if (width <= 0 || height <= 0 || argb.size < width * height) return
    val step = (max(width, height) + GRID - 1) / GRID
    val w = (width + step - 1) / step
    val h = (height + step - 1) / step
    val inside = BooleanArray(w * h)
    for (y in 0 until height) {
      val row = (y / step) * w
      for (x in 0 until width) {
        if ((argb[y * width + x] ushr 24) > CutoutGeometry.ALPHA_THRESHOLD) inside[row + x / step] = true
      }
    }
    val parts = label(inside, w, h, value = true)
    val biggest = parts.sizes.maxOrNull() ?: return
    val gaps = label(inside, w, h, value = false)
    val drop = BooleanArray(w * h) { i ->
      parts.ids[i] >= 0 && parts.sizes[parts.ids[i]] < biggest * SPECK_SHARE
    }
    val fill = BooleanArray(w * h) { i ->
      val id = gaps.ids[i]
      id >= 0 && !gaps.open[id] && gaps.sizes[id] <= biggest * HOLE_SHARE
    }
    if (drop.none { it } && fill.none { it }) return
    val filled = grow(fill, w, h)
    for (y in 0 until height) {
      val row = (y / step) * w
      for (x in 0 until width) {
        val cell = row + x / step
        val i = y * width + x
        if (drop[cell]) {
          argb[i] = argb[i] and 0xFFFFFF
        } else if (filled[cell]) {
          argb[i] = argb[i] or (0xFF shl 24)
        }
      }
    }
  }

  /**
   * The connected shapes in [argb], biggest first, at most [most] and none below [share] of the biggest:
   * one picture as big as [argb] each. Empty when it is one shape anyway.
   */
  fun apart(argb: IntArray, width: Int, height: Int, most: Int, share: Float): List<IntArray> {
    val step = (max(width, height) + GRID - 1) / GRID
    val w = (width + step - 1) / step
    val h = (height + step - 1) / step
    val inside = BooleanArray(w * h)
    for (i in 0 until width * height) {
      if ((argb[i] ushr 24) > CutoutGeometry.ALPHA_THRESHOLD) inside[i / width / step * w + i % width / step] = true
    }
    val parts = label(inside, w, h, value = true)
    val biggest = parts.sizes.maxOrNull() ?: return emptyList()
    val kept = parts.sizes.indices.filter { parts.sizes[it] >= biggest * share }
      .sortedByDescending { parts.sizes[it] }
      .take(most)
    if (kept.size < 2) return emptyList()
    return kept.map { id ->
      val own = grow(BooleanArray(w * h) { parts.ids[it] == id }, w, h)
      IntArray(width * height) { i -> if (own[i / width / step * w + i % width / step]) argb[i] else 0 }
    }
  }

  /** Connected parts: [ids] per cell (-1 = none), [sizes] and whether a part touches the border ([open]). */
  private class Parts(val ids: IntArray, val sizes: List<Int>, val open: List<Boolean>)

  private fun label(cells: BooleanArray, w: Int, h: Int, value: Boolean): Parts {
    val ids = IntArray(w * h) { -1 }
    val sizes = ArrayList<Int>()
    val open = ArrayList<Boolean>()
    val queue = IntArray(w * h)
    for (start in cells.indices) {
      if (cells[start] != value || ids[start] >= 0) continue
      val id = sizes.size
      var head = 0
      var tail = 0
      var border = false
      queue[tail++] = start
      ids[start] = id
      while (head < tail) {
        val cell = queue[head++]
        val x = cell % w
        val y = cell / w
        if (x == 0 || y == 0 || x == w - 1 || y == h - 1) border = true
        for (dy in -1..1) {
          for (dx in -1..1) {
            // Gaps only connect along edges, so a one-cell diagonal line still closes a hole.
            if (dx == 0 && dy == 0 || !value && dx != 0 && dy != 0) continue
            val nx = x + dx
            val ny = y + dy
            if (nx !in 0 until w || ny !in 0 until h) continue
            val next = ny * w + nx
            if (cells[next] != value || ids[next] >= 0) continue
            ids[next] = id
            queue[tail++] = next
          }
        }
      }
      sizes.add(tail)
      open.add(border)
    }
    return Parts(ids, sizes, open)
  }

  /** [cells] one cell wider on every side, so the soft rim of a hole is closed too. */
  private fun grow(cells: BooleanArray, w: Int, h: Int): BooleanArray {
    val out = cells.copyOf()
    for (i in cells.indices) {
      if (!cells[i]) continue
      val x = i % w
      val y = i / w
      for (ny in max(0, y - 1)..minOf(h - 1, y + 1)) {
        for (nx in max(0, x - 1)..minOf(w - 1, x + 1)) out[ny * w + nx] = true
      }
    }
    return out
  }
}
