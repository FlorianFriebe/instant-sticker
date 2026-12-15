package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Test

class FrameStripTest {
  @Test
  fun startTimesAddUpTheDurations() {
    assertEquals(listOf(500L, 580L, 680L), FrameStrip.startTimes(listOf(80, 100, 40), 500L))
  }

  @Test
  fun zeroDurationStillMovesOn() {
    assertEquals(listOf(0L, 1L), FrameStrip.startTimes(listOf(0, 10), 0L))
  }
}
