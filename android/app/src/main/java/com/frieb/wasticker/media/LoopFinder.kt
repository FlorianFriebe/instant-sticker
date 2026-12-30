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

  /** Fewest samples in a row that must repeat, also as a share of the period (1.7 runs on screen are enough). */
  private const val MIN_STRETCH = 8
  private const val MIN_REPEAT = 0.65f

  /** Fewest samples the loop has to be on screen in all: a short period must come back several times. */
  private const val MIN_COVERED = 45

  /** Least change within a period, and how far below it a repeat has to stay (plus the picture's own step). */
  private const val MIN_CHANGE = 1f
  private const val SAME_SHARE = 0.08f
  private const val STEP_SHARE = 0.3f

  /** A recording compresses the same picture a little differently each time: this much is still the same. */
  private const val CODEC_DIFF = 2.4f
  private const val CODEC_SHARE = 0.2f

  /**
   * In a real loop every picture comes back equally well; one that only passes by the same place gets close and
   * leaves again. Share of the matching samples that must lie near the best quarter, by how much repeats.
   */
  private const val EVEN_SHARE = 0.3f
  private const val EVEN_SHARE_SHORT = 0.6f
  private const val EVEN_FACTOR = 1.35f
  private const val EVEN_EXTRA = 0.2f
  private const val MAX_MISSES = 1

  /** Samples around a moment that say how far the picture jumps from one to the next (a GIF at 8 pictures per second). */
  private const val STEP_REACH = 4

  /** Share of the longest repeating part a shorter period must reach. */
  private const val COVER_SHARE = 0.85f

  /** Movement a part seen only once and a bit has to show, against the change within the period. */
  private const val MOVE_SHARE = 0.5f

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
   * Looks for a repeating stretch first, wherever it begins; a clip that is the GIF from start to
   * end but changes little is then compared as a whole.
   */
  fun findRun(samples: List<IntArray>): Run? = stretchRun(samples) ?: wholeRun(samples)

  /** Where the clip matches itself [lag] samples later: from sample [start] on, [length] in a row. */
  private data class Stretch(val lag: Int, val start: Int, val length: Int, val error: Float) {
    /** Samples that belong to the loop: the matching ones and the run they are compared with. */
    val covered get() = lag + length
  }

  /**
   * The loop as the stretch of the clip that repeats, so a comment list or another video before the
   * GIF does not matter. For every lag it looks for the longest row of samples that look the same one
   * lag later, measured against how much the picture changes in between.
   */
  private fun stretchRun(samples: List<IntArray>): Run? {
    val n = samples.size
    if (n < MIN_LAG * 3) return null
    val next = profile(samples, 1)
    val noise = next.sortedArray()[next.size / 10]
    // The period rarely falls on whole samples, so a repeat may be off by one step of the picture.
    val steps = FloatArray(n) { i -> (i - STEP_REACH..i + STEP_REACH).maxOf { next[it.coerceIn(0, n - 2)] } - noise }

    /** Biggest change seen so far between a sample and the ones after it, up to the current lag. */
    val moved = FloatArray(n)
    val found = ArrayList<Stretch>()
    for (lag in 1..n - MIN_STRETCH) {
      val row = profile(samples, lag)
      for (i in row.indices) moved[i] = max(moved[i], row[i])
      if (lag < MIN_LAG) continue
      bestStretch(row, moved, steps, noise, lag)?.takeIf {
        movesInside(samples, it, moved, noise)
      }?.let { found.add(it) }
    }
    val widest = found.maxOfOrNull { it.covered } ?: return null
    // A short gesture inside the GIF may repeat too; the loop is what repeats (almost) all along.
    val first = found.first { it.covered >= widest * COVER_SHARE }
    // Its neighbours match nearly as well, the period is where the pictures are closest.
    val best = found.filter { it.lag - first.lag in 0..max(2, first.lag / 10) && it.covered >= widest * COVER_SHARE }
      .minBy { it.error }
    return Run(best.start, sharpenInside(samples, best))
  }

  /** The longest row of matching samples in [row]; single misses (a dropped frame) are forgiven. */
  private fun bestStretch(row: FloatArray, moved: FloatArray, steps: FloatArray, noise: Float, lag: Int): Stretch? {
    var best: Stretch? = null
    var from = -1
    var misses = 0
    var sum = 0f
    var good = 0
    var last = -1
    fun close() {
      val length = last - from + 1
      val needed = maxOf(MIN_STRETCH, (lag * MIN_REPEAT).roundToInt(), MIN_COVERED - lag)
      val long = length >= needed && length > (best?.length ?: 0)
      if (from >= 0 && long && isEven(row.copyOfRange(from, last + 1), length < lag)) {
        best = Stretch(lag, from, length, sum / good)
      }
      from = -1
      misses = 0
      sum = 0f
      good = 0
    }
    for (i in row.indices) {
      val change = moved[i] - noise
      val same = max(change * SAME_SHARE, min(CODEC_DIFF, change * CODEC_SHARE))
      if (change >= MIN_CHANGE && row[i] - noise <= same + min(steps[i], change * STEP_SHARE)) {
        if (from < 0) from = i
        last = i
        sum += row[i]
        good++
        misses = 0
      } else if (from >= 0 && ++misses > MAX_MISSES) {
        close()
      }
    }
    close()
    return best
  }

  /** The pictures come back equally well all along the stretch (see [EVEN_SHARE]). */
  private fun isEven(errors: FloatArray, short: Boolean): Boolean {
    val limit = errors.sortedArray()[errors.size / 4] * EVEN_FACTOR + EVEN_EXTRA
    return errors.count { it <= limit } >= errors.size * (if (short) EVEN_SHARE_SHORT else EVEN_SHARE)
  }

  /** A still picture that comes back is no loop: something has to move in the part seen twice. */
  private fun movesInside(samples: List<IntArray>, s: Stretch, moved: FloatArray, noise: Float): Boolean {
    if (s.length >= s.lag) return true
    val change = moved[s.start] - noise
    return (s.start + 1 until s.start + s.length).any {
      diff(samples[s.start], samples[it]) - noise >=
        change * MOVE_SHARE
    }
  }

  /** The period in fractions of a sample, from the later repeats inside the stretch. */
  private fun sharpenInside(samples: List<IntArray>, s: Stretch): Float {
    val end = s.start + s.covered
    var period = s.lag.toFloat()
    var times = 2
    while (s.start + s.lag * times + MIN_STRETCH <= end) {
      val expected = (period * times).roundToInt()
      val best = (expected - 2..expected + 2)
        .filter { s.start + it + MIN_STRETCH <= end }
        .minByOrNull { lag -> (s.start until end - lag).map { diff(samples[it], samples[it + lag]) }.average() }
        ?: break
      period = best.toFloat() / times
      times++
    }
    return period
  }

  /**
   * Compares the whole clip with itself at every lag; the shortest lag that matches is the period,
   * its later multiples sharpen it to a fraction of a sample.
   */
  private fun wholeRun(samples: List<IntArray>): Run? {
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
