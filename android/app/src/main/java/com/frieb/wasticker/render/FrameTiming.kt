package com.frieb.wasticker.render

import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.roundToLong

/**
 * Frame durations that add up to the clip's exact length, so picture and sound stay together loop
 * after loop. Rounds the running total instead of every single frame. Pure Kotlin, covered by JUnit.
 */
object FrameTiming {

  /** Frames to use with their durations, and the ones that got no time of their own (to recycle). */
  class Timed<T>(val kept: List<Pair<T, Int>>, val dropped: List<T>)

  /** Whole milliseconds for consecutive durations in microseconds; the sum is off by at most half a ms. */
  fun toMs(durationsUs: List<Long>): List<Int> {
    var atUs = 0L
    var atMs = 0L
    return durationsUs.map { us ->
      atUs += us
      val endMs = (atUs + 500) / 1000
      (endMs - atMs).toInt().also { atMs = endMs }
    }
  }

  /** The part of a frame shown from [frameStart] to [frameEnd] that lies between [start] and [end] (ms). */
  fun inside(frameStart: Long, frameEnd: Long, start: Long, end: Long): Int =
    (min(frameEnd, end) - max(frameStart, start)).coerceAtLeast(0L).toInt()

  /** [frames] played [speed] times as fast. */
  fun <T> atSpeed(frames: List<Pair<T, Int>>, speed: Float): Timed<T> = atTempo(frames) { it / speed.toDouble() }

  /**
   * [frames] at a tempo that may change: [playedAt] gives the sticker time of a moment, both in ms
   * from the first frame on. Where frames would be shorter than
   * [StickerGeometry.MIN_FRAME_MS], some are left out and their neighbours take over their time.
   */
  fun <T> atTempo(frames: List<Pair<T, Int>>, playedAt: (Double) -> Double): Timed<T> {
    if (frames.isEmpty()) return Timed(frames, emptyList())
    val minMs = StickerGeometry.MIN_FRAME_MS
    val kept = ArrayList<T>(frames.size)
    val starts = ArrayList<Long>(frames.size)
    val dropped = ArrayList<T>()
    var raw = 0L
    var keptRaw = 0
    for ((frame, duration) in frames) {
      val start = playedAt(raw.toDouble()).roundToLong()
      raw += duration
      if (starts.isEmpty() || start - starts.last() >= minMs) {
        kept.add(frame)
        starts.add(start)
        keptRaw = duration
      } else if (duration > keptRaw) {
        // Of two frames that share the time, the one shown longer stays.
        dropped.add(kept.last())
        kept[kept.lastIndex] = frame
        keptRaw = duration
      } else {
        dropped.add(frame)
      }
    }
    val end = playedAt(raw.toDouble()).roundToLong()
    if (kept.size > 1 && end - starts.last() < minMs) {
      dropped.add(kept.removeAt(kept.lastIndex))
      starts.removeAt(starts.lastIndex)
    }
    return Timed(
      kept.mapIndexed { i, frame ->
        val until = if (i < starts.lastIndex) starts[i + 1] else end
        frame to (until - starts[i]).toInt().coerceIn(minMs, StickerGeometry.MAX_FRAME_MS)
      },
      dropped
    )
  }

  /**
   * "Hin und her" for a clip whose sound runs forth and back as well: [played] leaves out the
   * repeated first and last frame, so their time goes to all frames alike and [totalMs] is met.
   */
  fun <T> stretchTo(played: List<Pair<T, Int>>, totalMs: Int): List<Pair<T, Int>> {
    val sum = played.sumOf { it.second }
    if (sum <= 0 || sum >= totalMs) return played
    var at = 0L
    var atMs = 0
    return played.map { (frame, duration) ->
      at += duration
      val endMs = (at.toDouble() * totalMs / sum).roundToInt()
      (frame to endMs - atMs).also { atMs = endMs }
    }
  }
}
