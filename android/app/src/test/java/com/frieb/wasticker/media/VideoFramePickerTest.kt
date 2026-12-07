package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class VideoFramePickerTest {

  /** Offers frames at [ptsMs] and returns which were kept plus the counts. */
  private fun run(picker: VideoFramePicker, ptsMs: List<Long>): Pair<List<Long>, List<Int>> {
    val kept = ptsMs.filter { picker.offer(it * 1000L) }
    return kept to picker.finish()
  }

  @Test
  fun sixtyFpsVideoKeepsEveryOtherFrameForThirtyFpsTargets() {
    val picker = VideoFramePicker(startUs = 0, stepUs = 33_333, targetCount = 4)
    val frames = (0 until 12).map { (it * 16_667L) / 1000L }
    val (kept, counts) = run(picker, frames)
    assertEquals(listOf(0L, 33L, 66L, 100L), kept)
    assertEquals(listOf(1, 1, 1, 1), counts)
  }

  @Test
  fun stillScreenGapIsAddedToTheFrameBefore() {
    // Screen recordings write no frames while nothing moves.
    val picker = VideoFramePicker(startUs = 0, stepUs = 100_000, targetCount = 6)
    val (kept, counts) = run(picker, listOf(0L, 400L, 500L))
    assertEquals(listOf(0L, 400L, 500L), kept)
    assertEquals(listOf(4, 1, 1), counts)
    assertEquals(6, counts.sum())
  }

  @Test
  fun framesBeforeTheStartAreSkipped() {
    val picker = VideoFramePicker(startUs = 1_000_000, stepUs = 50_000, targetCount = 2)
    assertFalse(picker.offer(0))
    assertFalse(picker.offer(500_000))
    assertTrue(picker.offer(1_000_000))
    assertTrue(picker.offer(1_050_000))
    assertTrue(picker.done)
    assertFalse(picker.offer(1_100_000))
    assertEquals(listOf(1, 1), picker.finish())
  }

  @Test
  fun lateFirstFrameTakesTheTargetsBeforeIt() {
    val picker = VideoFramePicker(startUs = 0, stepUs = 100_000, targetCount = 4)
    val (kept, counts) = run(picker, listOf(250L, 300L))
    assertEquals(listOf(250L, 300L), kept)
    assertEquals(4, counts.sum())
    assertEquals(3, counts[0])
  }

  @Test
  fun videoEndingEarlyGivesTheRestToTheLastFrame() {
    val picker = VideoFramePicker(startUs = 0, stepUs = 100_000, targetCount = 5)
    val (_, counts) = run(picker, listOf(0L, 100L))
    assertEquals(listOf(1, 4), counts)
  }
}
