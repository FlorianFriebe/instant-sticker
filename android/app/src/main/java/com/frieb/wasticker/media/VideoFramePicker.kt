package com.frieb.wasticker.media

/**
 * Picks which decoded video frames become sticker frames while the video plays through once
 * ([SequentialVideoFrames]): one frame per target time, the frame shown at that moment.
 *
 * Targets lie at `startUs + i * stepUs`. A frame is kept for the next open target once it is no
 * more than half a source frame early. Targets the video skips (a still screen in a screen
 * recording has few frames) are added to the frame shown before them, so the timing stays right.
 * Pure Kotlin, covered by JUnit.
 */
internal class VideoFramePicker(
  private val startUs: Long,
  private val stepUs: Long,
  private val targetCount: Int
) {
  private val counts = ArrayList<Int>(targetCount)
  private var next = 0
  private var lastPtsUs = Long.MIN_VALUE
  private var minIntervalUs = Long.MAX_VALUE
  private var pendingBeforeFirst = 0

  /** True once every target has a frame. */
  val done: Boolean get() = next >= targetCount

  /** Last presentation time worth decoding; frames after it can't fill a target. */
  val endUs: Long get() = startUs + stepUs * targetCount

  private fun target(i: Int): Long = startUs + stepUs * i

  /** Offers the next decoded frame (presentation order); true = convert and keep it. */
  fun offer(ptsUs: Long): Boolean {
    if (done) return false
    if (lastPtsUs != Long.MIN_VALUE && ptsUs > lastPtsUs) {
      minIntervalUs = minOf(minIntervalUs, ptsUs - lastPtsUs)
    }
    lastPtsUs = ptsUs
    val tolUs = minOf(stepUs / 2, if (minIntervalUs == Long.MAX_VALUE) stepUs / 2 else minIntervalUs / 2)

    // Targets this frame is already past belong to the frame before (still on screen then).
    while (next < targetCount && target(next) + tolUs < ptsUs && target(next) + stepUs <= ptsUs) {
      if (counts.isEmpty()) pendingBeforeFirst++ else counts[counts.lastIndex] = counts.last() + 1
      next++
    }
    if (done) return false
    if (ptsUs < target(next) - tolUs) return false

    counts.add(1 + pendingBeforeFirst)
    pendingBeforeFirst = 0
    next++
    return true
  }

  /**
   * How many targets each kept frame covers (its duration is `count * step`). Targets after the
   * last frame go to the last frame.
   */
  fun finish(): List<Int> {
    if (counts.isNotEmpty() && next < targetCount) {
      counts[counts.lastIndex] = counts.last() + (targetCount - next)
      next = targetCount
    }
    return counts.toList()
  }
}
