/** Converts the edge of a distance-field mask into closed paths for styled outlines. */
package com.frieb.wasticker.render

import android.graphics.Path

internal object MaskBoundary {
  fun path(mask: FloatArray, w: Int, h: Int): Path {
    val stride = w + 1
    val edges = mutableMapOf<Int, MutableList<Int>>()
    fun inside(x: Int, y: Int) = x in 0 until w && y in 0 until h && mask[y * w + x] >= 0.5f
    fun edge(from: Int, to: Int) {
      edges.getOrPut(from) { mutableListOf() }.add(to)
    }
    for (y in 0 until h) {
      for (x in 0 until w) {
        if (!inside(x, y)) continue
        val a = y * stride + x
        if (!inside(x, y - 1)) edge(a, a + 1)
        if (!inside(x + 1, y)) edge(a + 1, a + stride + 1)
        if (!inside(x, y + 1)) edge(a + stride + 1, a + stride)
        if (!inside(x - 1, y)) edge(a + stride, a)
      }
    }
    return Path().apply {
      while (edges.isNotEmpty()) {
        val first = edges.keys.first()
        moveTo((first % stride).toFloat(), (first / stride).toFloat())
        var cursor = first
        do {
          val nextEdges = edges[cursor] ?: break
          val next = nextEdges.removeAt(nextEdges.lastIndex)
          if (nextEdges.isEmpty()) edges.remove(cursor)
          lineTo((next % stride).toFloat(), (next / stride).toFloat())
          cursor = next
        } while (cursor != first)
        if (cursor == first) close()
      }
    }
  }
}
