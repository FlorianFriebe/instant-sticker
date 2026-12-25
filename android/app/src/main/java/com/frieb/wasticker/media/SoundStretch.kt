package com.frieb.wasticker.media

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.roundToInt

/**
 * Plays a sound faster or slower without changing its pitch ("Einpassen"): overlapping 40-ms grains,
 * each taken from the spot near its place that continues the one before best (WSOLA). Pure Kotlin.
 */
object SoundStretch {
  /** How far a grain may move to fit, as part of a grain. */
  private const val SEARCH_PART = 4

  /** Offsets tried and samples compared per try; coarser is faster and still inaudible. */
  private const val OFFSET_STEP = 4
  private const val COMPARE_STEP = 8

  /** [input] at [tempo] times its speed; the result is exactly `size / tempo` samples long. */
  fun stretch(
    input: FloatArray,
    rate: Int,
    tempo: Double,
  ): FloatArray {
    if (tempo <= 0.0 || abs(tempo - 1.0) < 1e-3 || input.isEmpty()) return input
    return follow(input, rate, (input.size / tempo).roundToInt()) { it * tempo }
  }

  /**
   * [size] samples of [input] at a tempo that may change, with constant pitch ("Tempo", #420):
   * [sourceAt] says which sample of [input] belongs at a sample of the result.
   */
  fun follow(
    input: FloatArray,
    rate: Int,
    size: Int,
    sourceAt: (Int) -> Double,
  ): FloatArray {
    val out = FloatArray(size.coerceAtLeast(0))
    if (input.isEmpty() || out.isEmpty()) return out
    val hop = rate / 50
    val grain = hop * 2
    if (input.size < grain * 2) return SoundMath.resample(input, input.size, out.size).copyOf(out.size)
    val window = FloatArray(grain) { (0.5 - 0.5 * cos(2 * PI * it / grain)).toFloat() }
    var previous = -1
    var at = 0
    while (at < out.size) {
      val wanted = sourceAt(at).roundToInt().coerceAtMost(input.size - 1)
      val from = if (previous < 0) 0 else bestStart(input, wanted, previous + hop, hop, grain / SEARCH_PART)
      for (i in 0 until grain) {
        val o = at + i
        val s = from + i
        if (o >= out.size || s >= input.size) break
        // The first grain has nothing before it to overlap with.
        out[o] += input[s] * if (previous < 0 && i < hop) 1f else window[i]
      }
      previous = from
      at += hop
    }
    return out
  }

  /** The start near [wanted] whose sound looks most like what would follow at [next]. */
  private fun bestStart(
    input: FloatArray,
    wanted: Int,
    next: Int,
    length: Int,
    reach: Int,
  ): Int {
    var best = wanted
    var bestScore = Float.NEGATIVE_INFINITY
    for (offset in -reach..reach step OFFSET_STEP) {
      val start = wanted + offset
      if (start < 0 || start + length > input.size) continue
      var match = 0f
      var energy = 1e-6f
      for (i in 0 until length step COMPARE_STEP) {
        if (next + i >= input.size) break
        match += input[start + i] * input[next + i]
        energy += input[start + i] * input[start + i]
      }
      val score = match / kotlin.math.sqrt(energy)
      if (score > bestScore) {
        bestScore = score
        best = start
      }
    }
    return best
  }
}
