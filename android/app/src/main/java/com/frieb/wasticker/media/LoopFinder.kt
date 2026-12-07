package com.frieb.wasticker.media

import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

/**
 * Finds one clean run of a looping GIF in a screen recording ("Start und Ende erkennen").
 * Pure math on small frame samples (ARGB grids of the GIF area taken every `stepMs`), so it
 * is covered by plain JVM tests (LoopFinderTest).
 */
object LoopFinder {

  /** A loop that starts at sample [start] and repeats every [period] samples. */
  data class Loop(val start: Int, val period: Int)

  /** Mean channel difference (0..255) between two samples of the same grid. */
  fun diff(a: IntArray, b: IntArray): Float {
    if (a.isEmpty() || a.size != b.size) return 255f
    var sum = 0L
    for (i in a.indices) {
      val x = a[i]
      val y = b[i]
      sum += max(
        abs(((x shr 16) and 0xFF) - ((y shr 16) and 0xFF)),
        max(abs(((x shr 8) and 0xFF) - ((y shr 8) and 0xFF)), abs((x and 0xFF) - (y and 0xFF)))
      )
    }
    return sum.toFloat() / a.size
  }

  private fun percentile(values: List<Float>, p: Float): Float {
    if (values.isEmpty()) return Float.MAX_VALUE
    val sorted = values.sorted()
    return sorted[((sorted.size - 1) * p).toInt().coerceIn(0, sorted.size - 1)]
  }

  /**
   * The shortest repeat of the content and the first sample where a whole repeat begins, or
   * null when nothing moves or nothing repeats. [minPeriod] keeps tiny flickers from counting.
   */
  fun findLoop(samples: List<IntArray>, minPeriod: Int = 3): Loop? {
    val n = samples.size
    if (n < minPeriod * 2 + 1) return null
    val neighbour = (0 until n - 1).map { diff(samples[it], samples[it + 1]) }
    val motion = percentile(neighbour, 0.5f)
    // Nothing moves: no loop to find.
    if (motion < 1.5f) return null

    val maxPeriod = n / 2
    val score = FloatArray(maxPeriod + 1) { Float.MAX_VALUE }
    for (k in minPeriod..maxPeriod) {
      score[k] = percentile((0 until n - k).map { diff(samples[it], samples[it + k]) }, 0.3f)
    }
    val typical = percentile((minPeriod..maxPeriod).map { score[it] }, 0.5f)
    // A true repeat matches much better than other lags and better than neighbouring frames.
    val good = min(typical * 0.35f, motion * 0.6f)
    var period = -1
    for (k in minPeriod..maxPeriod) {
      val localMin = score[k] <= score[k - 1] && (k == maxPeriod || score[k] <= score[k + 1])
      if (score[k] <= good && localMin) {
        period = k
        break
      }
    }
    if (period < 0) return null
    val match = max(score[period] * 1.5f, 1f)
    for (i in 0 until n - period - 1) {
      if (diff(samples[i], samples[i + period]) <= match &&
        diff(samples[i + 1], samples[i + 1 + period]) <= match
      ) {
        return Loop(i, period)
      }
    }
    return null
  }

  /**
   * Fine-tunes a loop found on a coarse grid: of all [startCandidates] × [endCandidates] pairs
   * (samples with their times in ms) whose distance is near [periodMs], the pair that looks most
   * alike. Returns start and end time in ms.
   */
  fun refine(
    startCandidates: List<Pair<Long, IntArray>>,
    endCandidates: List<Pair<Long, IntArray>>,
    periodMs: Long,
    toleranceMs: Long
  ): Pair<Long, Long>? {
    var best: Pair<Long, Long>? = null
    var bestDiff = Float.MAX_VALUE
    for ((ta, a) in startCandidates) {
      for ((tb, b) in endCandidates) {
        if (abs((tb - ta) - periodMs) > toleranceMs || tb <= ta) continue
        val d = diff(a, b)
        if (d < bestDiff) {
          bestDiff = d
          best = ta to tb
        }
      }
    }
    return best
  }
}
