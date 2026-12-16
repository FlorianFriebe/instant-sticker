package com.frieb.wasticker.render

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class FrameEditsTest {
  private val frames = listOf("a" to 100, "b" to 100, "c" to 100)

  @Test
  fun dropsAndHoldsByStartTime() {
    val applied = FrameEdits(drops = setOf(1100L), holds = setOf(1200L)).apply(frames, 1000L)
    assertEquals(listOf("a" to 100, "c" to 200), applied.kept)
    assertEquals(listOf("b"), applied.dropped)
  }

  @Test
  fun appliesHalfAndQuadrupleDurationsInTheSourceRange() {
    val applied = FrameEdits(
      holds = setOf(1100L),
      factors = mapOf(1000L to 0.5, 1100L to 1.0, 1200L to 4.0)
    ).apply(frames, 1000L)
    assertEquals(listOf("a" to 50, "b" to 100, "c" to 400), applied.kept)
  }

  @Test
  fun editInsideALongerFrameMatchesIt() {
    val applied = FrameEdits(drops = setOf(1150L)).apply(frames, 1000L)
    assertEquals(listOf("a", "c"), applied.kept.map { it.first })
  }

  @Test
  fun neverDropsEveryFrame() {
    val applied = FrameEdits(drops = setOf(0L, 100L, 200L)).apply(frames, 0L)
    assertEquals(frames, applied.kept)
    assertTrue(applied.dropped.isEmpty())
  }

  @Test
  fun noEditsKeepsTheList() {
    assertEquals(frames, FrameEdits().apply(frames, 0L).kept)
  }
}
