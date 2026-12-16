/** Finds strong horizontal and vertical luminance transitions across most of an image. */
package com.frieb.wasticker.media

internal object CropEdgeDetector {
  data class Lines(val x: List<Double>, val y: List<Double>)
  private data class Candidate(val at: Int, val strength: Int)

  fun detect(w: Int, h: Int, pixel: (x: Int, y: Int) -> Int): Lines = Lines(
    scan(w, h, pixel),
    scan(h, w) { y, x -> pixel(x, y) }
  )

  private fun scan(extent: Int, across: Int, pixel: (Int, Int) -> Int): List<Double> {
    if (extent < 3 || across < 8) return emptyList()
    val count = minOf(48, across)
    fun line(at: Int) = IntArray(count) { i -> luma(pixel(at, (2 * i + 1) * across / (2 * count))) }
    val candidates = ArrayList<Candidate>()
    var before = line(0)
    for (at in 1 until extent) {
      val after = line(at)
      var rising = 0
      var falling = 0
      var up = 0
      var down = 0
      for (i in before.indices) {
        val difference = after[i] - before[i]
        if (difference >= 36) {
          rising += difference
          up++
        } else if (difference <= -36) {
          falling -= difference
          down++
        }
      }
      val strongest = maxOf(if (up * 3 >= count * 2) rising else 0, if (down * 3 >= count * 2) falling else 0)
      if (strongest > 0) candidates.add(Candidate(at, strongest))
      before = after
    }

    val kept = ArrayList<Candidate>()
    val separation = maxOf(2, extent / 150)
    for (candidate in candidates.sortedByDescending { it.strength }) {
      if (kept.none { kotlin.math.abs(it.at - candidate.at) < separation }) kept.add(candidate)
      if (kept.size >= 24) break
    }
    return kept.map { it.at.toDouble() / extent }.sorted()
  }

  private fun luma(color: Int): Int =
    (55 * (color ushr 16 and 255) + 183 * (color ushr 8 and 255) + 18 * (color and 255)) ushr 8
}
