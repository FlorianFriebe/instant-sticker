package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class LoopFinderTest {

  /** A flat grid whose grey level stands for one GIF frame. */
  private fun frame(level: Int) = IntArray(64) { (0xFF shl 24) or (level shl 16) or (level shl 8) or level }

  /** A GIF with [len] different frames, looping. */
  private fun gif(len: Int, phase: Int) = frame(30 + ((phase % len) * 180 / len))

  @Test
  fun findsThePeriodOfALoopingGif() {
    val samples = (0 until 40).map { gif(8, it) }
    val loop = LoopFinder.findLoop(samples)
    assertNotNull(loop)
    assertEquals(8, loop!!.period)
    assertEquals(0, loop.start)
  }

  @Test
  fun startsAfterTheGifAppears() {
    // 6 samples of a still screen, then the GIF loops (period 7).
    val samples = (0 until 6).map { frame(250) } + (0 until 35).map { gif(7, it) }
    val loop = LoopFinder.findLoop(samples)
    assertNotNull(loop)
    assertEquals(7, loop!!.period)
    assertEquals(6, loop.start)
  }

  @Test
  fun noLoopWhenNothingMovesOrNothingRepeats() {
    assertNull(LoopFinder.findLoop((0 until 30).map { frame(100) }))
    // A fade that never comes back.
    assertNull(LoopFinder.findLoop((0 until 30).map { frame(it * 8) }))
  }

  @Test
  fun refinePicksTheMostAlikePairNearThePeriod() {
    val starts = listOf(1000L to frame(10), 1040L to frame(50), 1080L to frame(90))
    val ends = listOf(3000L to frame(80), 3040L to frame(52), 3080L to frame(200))
    assertEquals(1040L to 3040L, LoopFinder.refine(starts, ends, periodMs = 2000, toleranceMs = 100))
  }
}
