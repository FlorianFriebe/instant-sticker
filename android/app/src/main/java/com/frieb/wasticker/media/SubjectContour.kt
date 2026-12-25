/** Traces the outer line of a found subject, for the glow on the photo and for hitting it with a tap. */
package com.frieb.wasticker.media

import kotlin.math.abs
import kotlin.math.max

/** Pure: takes the alpha of a picture and returns its biggest outline as normalized points. */
object SubjectContour {
  private const val GRID = 200
  private const val MAX_POINTS = 140
  private const val SMOOTH_PASSES = 3

  /**
   * x,y pairs (0..1) around the biggest part of the subject; empty when there is none.
   * [alphaAt] gives the alpha (0..255) of a pixel of the [width]×[height] picture.
   */
  fun trace(width: Int, height: Int, alphaAt: (Int, Int) -> Int): FloatArray {
    if (width <= 0 || height <= 0) return FloatArray(0)
    val step = (max(width, height) + GRID - 1) / GRID
    val w = (width + step - 1) / step
    val h = (height + step - 1) / step
    val inside = BooleanArray(w * h) { i ->
      val x = minOf(width - 1, (i % w) * step + step / 2)
      val y = minOf(height - 1, (i / w) * step + step / 2)
      alphaAt(x, y) >= 128
    }
    val loop = loops(inside, w, h).maxByOrNull { abs(area(it, w + 1)) } ?: return FloatArray(0)
    var xs = FloatArray(loop.size) { (loop[it] % (w + 1)).toFloat() }
    var ys = FloatArray(loop.size) { (loop[it] / (w + 1)).toFloat() }
    repeat(SMOOTH_PASSES) {
      xs = soften(xs)
      ys = soften(ys)
    }
    val every = max(1, (loop.size + MAX_POINTS - 1) / MAX_POINTS)
    val count = (loop.size + every - 1) / every
    return FloatArray(count * 2) { i ->
      val at = (i / 2) * every
      if (i % 2 == 0) (xs[at] * step / width).coerceIn(0f, 1f) else (ys[at] * step / height).coerceIn(0f, 1f)
    }
  }

  /** Average with the two neighbours on each side of a closed line. */
  private fun soften(v: FloatArray): FloatArray {
    val n = v.size
    return FloatArray(n) { i ->
      (v[(i + n - 2) % n] + v[(i + n - 1) % n] + v[i] + v[(i + 1) % n] + v[(i + 2) % n]) / 5f
    }
  }

  /** Closed lines along the cell edges, as corner numbers (stride [w] + 1), subject on the right. */
  private fun loops(inside: BooleanArray, w: Int, h: Int): List<IntArray> {
    val stride = w + 1
    val next = Array(stride * (h + 1)) { IntArray(2) { -1 } }
    fun at(x: Int, y: Int) = x in 0 until w && y in 0 until h && inside[y * w + x]
    fun edge(from: Int, to: Int) {
      if (next[from][0] < 0) next[from][0] = to else next[from][1] = to
    }
    for (y in 0 until h) {
      for (x in 0 until w) {
        if (!at(x, y)) continue
        val a = y * stride + x
        if (!at(x, y - 1)) edge(a, a + 1)
        if (!at(x + 1, y)) edge(a + 1, a + stride + 1)
        if (!at(x, y + 1)) edge(a + stride + 1, a + stride)
        if (!at(x - 1, y)) edge(a + stride, a)
      }
    }
    val out = ArrayList<IntArray>()
    for (start in next.indices) {
      while (next[start][0] >= 0) {
        val line = ArrayList<Int>()
        var cursor = start
        do {
          line.add(cursor)
          val options = next[cursor]
          val to = options[0]
          options[0] = options[1]
          options[1] = -1
          cursor = to
        } while (cursor != start && cursor >= 0)
        out.add(line.toIntArray())
      }
    }
    return out
  }

  private fun area(loop: IntArray, stride: Int): Float {
    var sum = 0f
    for (i in loop.indices) {
      val a = loop[i]
      val b = loop[(i + 1) % loop.size]
      sum += (a % stride).toFloat() * (b / stride) - (b % stride).toFloat() * (a / stride)
    }
    return sum / 2f
  }
}
