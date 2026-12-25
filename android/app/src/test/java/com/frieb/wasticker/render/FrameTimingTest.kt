package com.frieb.wasticker.render

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs

class FrameTimingTest {

  /** Frame durations of a video clip as they are read: evenly spread over [clipMs]. */
  private fun clip(clipMs: Int): List<Pair<Int, Int>> {
    val count = StickerGeometry.videoFrameCount(clipMs.toLong(), 60)
    return FrameTiming.toMs(List(count) { clipMs * 1000L / count }).mapIndexed { i, ms -> i to ms }
  }

  @Test
  fun pictureIsAsLongAsTheClipAtEverySpeed() {
    for (clipMs in 800..8_000 step 37) {
      for (speed in listOf(0.5f, 0.75f, 1f, 1.25f, 1.5f, 1.7f, 2f, 2.5f)) {
        val timed = FrameTiming.atSpeed(clip(clipMs), speed)
        val total = timed.kept.sumOf { it.second }
        assertTrue("$clipMs ms at $speed: $total ms", abs(total - clipMs / speed) <= 1.01f)
        assertTrue(timed.kept.all { it.second >= StickerGeometry.MIN_FRAME_MS })
      }
    }
  }

  @Test
  fun tooFastFramesAreLeftOutEvenly() {
    val timed = FrameTiming.atSpeed(List(6) { it to 33 }, 2f)
    assertEquals(listOf(0, 2, 4), timed.kept.map { it.first })
    assertEquals(listOf(1, 3, 5), timed.dropped)
    assertEquals(99, timed.kept.sumOf { it.second })
  }

  @Test
  fun theLongerOfTwoFramesStays() {
    val timed = FrameTiming.atSpeed(listOf("sliver" to 5, "long" to 95, "next" to 100), 1f)
    assertEquals(listOf("long" to 100, "next" to 100), timed.kept)
    assertEquals(listOf("sliver"), timed.dropped)
    assertEquals(listOf("long" to 100), FrameTiming.atSpeed(listOf("long" to 95, "sliver" to 5), 1f).kept)
  }

  @Test
  fun onlyThePartInsideTheRangeCounts() {
    assertEquals(100, FrameTiming.inside(0, 100, 0, 400))
    assertEquals(30, FrameTiming.inside(0, 100, 70, 400))
    assertEquals(20, FrameTiming.inside(380, 480, 70, 400))
    assertEquals(0, FrameTiming.inside(500, 600, 70, 400))
  }

  @Test
  fun forthAndBackTakesTwiceTheClip() {
    val frames = clip(2_000)
    val played = StickerGeometry.playbackFrames(frames, StickerGeometry.PLAYBACK_BOUNCE)
    val stretched = FrameTiming.stretchTo(played, 4_000)
    assertEquals(4_000, stretched.sumOf { it.second })
    assertEquals(played.map { it.first }, stretched.map { it.first })
    assertTrue(stretched.all { it.second in 33..35 })
  }
}
