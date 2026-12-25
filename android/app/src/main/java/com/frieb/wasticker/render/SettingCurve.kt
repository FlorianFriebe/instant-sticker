package com.frieb.wasticker.render

import kotlin.math.ln
import kotlin.math.max
import kotlin.math.pow

/** One point of a curve on the timeline: from [ms] on [value], gliding to the next one or, when [hard], jumping there. */
data class CurvePoint(val ms: Double, val value: Double, val hard: Boolean = false)

/**
 * A setting that changes over the clip ("Kurven", #420). The same rules as src/…/trim/curveMath.ts: outside
 * the points the nearest value holds, in between it eases (tempo on a logarithmic scale, volume straight).
 */
class SettingCurve(points: List<CurvePoint>, private val base: Double, private val logarithmic: Boolean) {
  val points: List<CurvePoint> = points.sortedBy { it.ms }

  fun valueAt(ms: Double): Double {
    if (points.isEmpty()) return base
    val i = points.indexOfLast { it.ms <= ms }
    if (i < 0) return points[0].value
    val from = points[i]
    val to = points.getOrNull(i + 1)
    if (to == null || from.hard) return from.value
    val t = (ms - from.ms) / max(0.001, to.ms - from.ms)
    val u = t * t * (3 - 2 * t)
    return if (logarithmic) {
      2.0.pow(log2(from.value) * (1 - u) + log2(to.value) * u)
    } else {
      from.value * (1 - u) + to.value * u
    }
  }

  private fun log2(v: Double) = ln(v) / ln(2.0)
}

/**
 * When each moment of the clip from [startMs] to [endMs] plays in the sticker, at the tempo of [tempo].
 * The one calculation for pictures and sound; the editor's preview uses its twin in curveMath.ts.
 */
class TimeMap(tempo: SettingCurve, private val startMs: Double, private val endMs: Double) {
  /** Moments of the clip and the sticker time that has passed there; straight in between. */
  private val source: DoubleArray
  private val played: DoubleArray
  private val endTempo = tempo.valueAt(max(startMs, endMs))

  /** Length in the sticker (ms). */
  val totalMs: Double

  init {
    val edges = listOf(startMs) + tempo.points.map { it.ms }.filter { it > startMs && it < endMs } + max(startMs, endMs)
    val at = ArrayList<Double>()
    val out = ArrayList<Double>()
    at.add(startMs)
    out.add(0.0)
    for (e in 1 until edges.size) {
      val step = (edges[e] - edges[e - 1]) / STEPS
      for (i in 0 until STEPS) {
        val speed = tempo.valueAt(edges[e - 1] + (i + 0.5) * step)
        at.add(edges[e - 1] + (i + 1) * step)
        out.add(out.last() + step / speed)
      }
    }
    source = at.toDoubleArray()
    played = out.toDoubleArray()
    totalMs = played.last()
  }

  /** Sticker time (ms) at which [ms] of the clip shows; held at both ends. */
  fun playedAt(ms: Double): Double = between(source, played, ms)

  /** Like [playedAt], but runs on at the last tempo after the end: frames shown longer reach past the clip. */
  fun playedOn(ms: Double): Double = playedAt(ms) + max(0.0, ms - source.last()) / endTempo

  /** Moment of the clip (ms) that shows at [playedMs] of the sticker. */
  fun sourceAt(playedMs: Double): Double = between(played, source, playedMs)

  private fun between(from: DoubleArray, to: DoubleArray, value: Double): Double {
    if (value <= from.first()) return to.first()
    if (value >= from.last()) return to.last()
    var low = 0
    var high = from.size - 1
    while (high - low > 1) {
      val mid = (low + high) / 2
      if (from[mid] <= value) low = mid else high = mid
    }
    val span = from[high] - from[low]
    return if (span <= 0) to[low] else to[low] + (value - from[low]) / span * (to[high] - to[low])
  }

  companion object {
    /** Pieces between two points; curveMath.ts has the same number, so both give the same times. */
    const val STEPS = 48
    const val MIN_TEMPO = 0.25
    const val MAX_TEMPO = 4.0

    /** [points] of the tempo, or [speed] all the way when there are none. */
    fun of(points: List<CurvePoint>, speed: Double, startMs: Double, endMs: Double): TimeMap {
      val safe = points.map { it.copy(value = it.value.coerceIn(MIN_TEMPO, MAX_TEMPO)) }
      return TimeMap(SettingCurve(safe, speed.coerceIn(MIN_TEMPO, MAX_TEMPO), logarithmic = true), startMs, endMs)
    }
  }
}
