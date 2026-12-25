package com.frieb.wasticker.media

import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Finds one clean run of a looping GIF ("Start und Ende erkennen"): in a screen recording read
 * frame by frame ([findRun]) or in a GIF file that holds several runs ([exactRun]).
 * Pure math on small colour grids ([FrameGrid]), so it is covered by plain JVM tests (LoopFinderTest).
 */
object LoopFinder {

  /** A run that starts at sample [start] and lasts [period] samples (a fraction: GIFs ignore our grid). */
  data class Run(val start: Int, val period: Float)

  /** Shorter repeats are flicker, not a loop. */
  private const val MIN_LAG = 4

  /** Below this mean colour difference (0..255) between any two moments nothing moves. */
  private const val MIN_MOTION = 0.35f

  /** Share of the best matching samples a lag is judged by: the screen before the GIF does not count. */
  private const val KEPT_SHARE = 0.85f

  /** How far a lag's difference may reach from "same picture" (0) to "any two moments" (1). */
  private const val REPEAT_LEVEL = 0.35f
  private const val VALLEY_LEVEL = 0.15f

  /** Two GIF frames this close are the same picture. */
  private const val SAME_FRAME = 1f

  /** Two GIF frames this far apart show that something moves. */
  private const val MOVED_FRAME = 3f
  private const val DELAY_TOLERANCE_MS = 10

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

  private fun median(values: FloatArray): Float {
    val s = values.sortedArray()
    val mid = s.size / 2
    return if (s.size % 2 == 1) s[mid] else (s[mid - 1] + s[mid]) / 2f
  }

  /** Differences of every sample to the one [lag] later. */
  private fun profile(samples: List<IntArray>, lag: Int): FloatArray =
    FloatArray(samples.size - lag) { diff(samples[it], samples[it + lag]) }

  private fun keptMean(profile: FloatArray): Float {
    val s = profile.sortedArray()
    val n = max(3, (s.size * KEPT_SHARE).toInt()).coerceAtMost(s.size)
    var sum = 0f
    for (i in 0 until n) sum += s[i]
    return sum / n
  }

  /**
   * One run of the loop in evenly spaced [samples], or null when nothing moves or nothing repeats.
   * Compares the whole clip with itself at every lag; the shortest lag that matches is the period,
   * its later multiples sharpen it to a fraction of a sample.
   */
  fun findRun(samples: List<IntArray>): Run? {
    val n = samples.size
    val maxLag = (n * 0.75f).toInt()
    if (maxLag < MIN_LAG * 2) return null
    val score = FloatArray(maxLag + 1) { Float.MAX_VALUE }
    for (lag in MIN_LAG..maxLag) score[lag] = keptMean(profile(samples, lag))

    val neighbours = profile(samples, 1).sortedArray()
    val noise = neighbours[neighbours.size / 10]
    val usual = median(score.copyOfRange(MIN_LAG, maxLag + 1))
    val lowest = (MIN_LAG..maxLag).minOf { score[it] }
    if (usual < noise + MIN_MOTION) return null
    if (lowest > noise + REPEAT_LEVEL * (usual - noise)) return null
    val match = lowest + VALLEY_LEVEL * (usual - lowest)

    // Slow motion also matches itself shortly after: leave that first valley.
    var lag = MIN_LAG
    while (lag <= maxLag && score[lag] <= match) lag++
    while (lag <= maxLag && score[lag] > match) lag++
    if (lag > maxLag) return null
    var valleyEnd = lag
    while (valleyEnd <= maxLag && score[valleyEnd] <= match) valleyEnd++
    val best = (lag until valleyEnd).minBy { score[it] }

    val start = firstMatch(profile(samples, best), best, match) ?: return null
    return Run(start, sharpen(score, best, maxLag))
  }

  /** The period in fractions of a sample, from where its 2nd, 3rd … repeat matches best. */
  private fun sharpen(score: FloatArray, best: Int, maxLag: Int): Float {
    var period = best.toFloat()
    var times = 2
    while (best * times <= maxLag) {
      val expected = (period * times).roundToInt()
      val from = max(MIN_LAG, expected - 2)
      val to = min(maxLag, expected + 2)
      if (to < from) break
      period = (from..to).minBy { score[it] }.toFloat() / times
      times++
    }
    return period
  }

  /** First sample from which half a period in a row looks the same one period later. */
  private fun firstMatch(profile: FloatArray, period: Int, match: Float): Int? {
    val same = max(match, median(profile) * 1.6f)
    val needed = max(3, min(period, profile.size) / 2)
    var inRow = 0
    for (i in profile.indices) {
      inRow = if (profile[i] <= same) inRow + 1 else 0
      if (inRow >= needed) return i - inRow + 1
    }
    return null
  }

  /**
   * Length in ms of one run in a GIF file that holds the same run several times, or null when it
   * holds just one. [delaysMs] are the frames' durations.
   */
  fun exactRun(samples: List<IntArray>, delaysMs: List<Int>): Long? {
    val n = min(samples.size, delaysMs.size)
    for (period in 2..n / 2) {
      val repeats = (0 until n - period).all {
        abs(delaysMs[it] - delaysMs[it + period]) <= DELAY_TOLERANCE_MS &&
          diff(samples[it], samples[it + period]) <= SAME_FRAME
      }
      if (!repeats) continue
      val moves = (1 until period).any { diff(samples[0], samples[it]) >= MOVED_FRAME }
      return if (moves) delaysMs.take(period).sumOf { it.toLong() } else null
    }
    return null
  }
}
