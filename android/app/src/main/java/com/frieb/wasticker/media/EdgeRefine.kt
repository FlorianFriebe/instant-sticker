/** Finds the end of thin, flat borders around a coarse crop in source pixels. */
package com.frieb.wasticker.media

import com.frieb.wasticker.media.RegionFinder.Box
import kotlin.math.abs

internal object EdgeRefine {
  private const val SAMPLES = 48
  private const val FLAT_DIFF = 12
  private const val EDGE_DIFF = 36
  private const val BORDER_LINES = 2
  private const val CONTENT_LINES = 2

  fun refine(w: Int, h: Int, crop: Box, pixel: (x: Int, y: Int) -> Int): Box {
    val left = findEdge(w, crop.left, crop.top, crop.bottom, pixel)
    val top = findEdge(h, crop.top, crop.left, crop.right) { y, x -> pixel(x, y) }
    val right = findEdge(w, w - crop.right, crop.top, crop.bottom) { x, y -> pixel(w - 1 - x, y) }
    val bottom = findEdge(h, h - crop.bottom, crop.left, crop.right) { y, x -> pixel(x, h - 1 - y) }
    val refined = Box(left, top, w - right, h - bottom)
    return if (refined.width >= crop.width / 2 && refined.height >= crop.height / 2) refined else crop
  }

  /** Coordinates are oriented so increasing depth always moves towards the picture. */
  private fun findEdge(
    extent: Int,
    edge: Int,
    from: Int,
    to: Int,
    pixel: (depth: Int, across: Int) -> Int
  ): Int {
    val span = to - from
    if (extent < 32 || span < 32) return edge
    val limit = (extent / 32).coerceIn(8, 48)
    val start = maxOf(0, edge - limit - BORDER_LINES)
    val end = minOf(extent - 1, edge + limit + CONTENT_LINES - 1)
    val margin = span / 5
    val length = span - 2 * margin
    val count = minOf(SAMPLES, length)
    val lines = Array(end - start + 1) { line ->
      IntArray(count) { i -> pixel(start + line, from + margin + (i * length) / count) }
    }

    fun share(depth: Int, predicate: (Int) -> Boolean): Int = lines[depth - start].count(predicate)

    fun boundary(at: Int): Boolean {
      val ref = lines[at - 1 - start][count / 2]
      if (ref ushr 24 < 240) return false
      val firstFlat = minOf(edge, maxOf(start, at - BORDER_LINES))
      for (depth in firstFlat until at) {
        if (share(depth) { it ushr 24 >= 240 && RegionFinder.colorDist(it, ref) <= FLAT_DIFF } * 100 < count * 95) {
          return false
        }
      }
      for (depth in at until at + CONTENT_LINES) {
        if (share(depth) { RegionFinder.colorDist(it, ref) >= EDGE_DIFF } * 100 < count * 65) return false
      }
      return true
    }

    val first = maxOf(if (start == 0) 1 else start + BORDER_LINES, edge - limit)
    val candidates = first..minOf(end - CONTENT_LINES + 1, edge + limit)
    return candidates.sortedBy { abs(it - edge) }.firstOrNull(::boundary) ?: edge
  }
}
