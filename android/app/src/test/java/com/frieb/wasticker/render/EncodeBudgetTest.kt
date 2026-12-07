package com.frieb.wasticker.render

import com.frieb.wasticker.render.StickerGeometry.AnimPreset
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class EncodeBudgetTest {

  @Test
  fun sizeFactorGrowsWithQuality() {
    assertEquals(1.0, EncodeBudget.sizeFactor(74), 1e-9)
    assertTrue(EncodeBudget.sizeFactor(50) < EncodeBudget.sizeFactor(60))
    assertTrue(EncodeBudget.sizeFactor(88) > 1.0)
  }

  @Test
  fun jumpsToThePresetExpectedToFit() {
    val presets = listOf(AnimPreset(65, 74), AnimPreset(65, 58), AnimPreset(65, 44), AnimPreset(40, 38))
    // 1.36× the limit: q58 (0.82) still too big, q44 (0.68) fits.
    val i = EncodeBudget.firstLikelyFit(presets, 680, 65, 500) { it.maxFrames }
    assertEquals(2, i)
    // Far too big: the last preset.
    assertEquals(3, EncodeBudget.firstLikelyFit(presets, 5000, 65, 500) { it.maxFrames })
  }

  @Test
  fun sharperOnlyWithRoomLeft() {
    assertEquals(88, EncodeBudget.sharperQuality(200, 74, 500))
    assertEquals(82, EncodeBudget.sharperQuality(360, 74, 500))
    assertNull(EncodeBudget.sharperQuality(480, 74, 500))
  }

  @Test
  fun highestFittingFindsTheBestQuality() {
    var calls = 0
    val q = EncodeBudget.highestFitting(20, 95) {
      calls++
      it <= 61
    }
    assertTrue(q!! in 59..61)
    assertTrue(calls <= 8)
    assertEquals(95, EncodeBudget.highestFitting(20, 95) { true })
    assertNull(EncodeBudget.highestFitting(20, 95) { false })
  }
}
