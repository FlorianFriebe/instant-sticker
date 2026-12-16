package com.frieb.wasticker.render

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Checks that each preference preserves its priority before touching the other dimension. */
class ExportQualityTest {
  @Test
  fun readsEachSettingAndDefaultsToBalanced() {
    for (quality in ExportQuality.entries) assertEquals(quality, ExportQuality.fromSetting(quality.setting))
    assertEquals(ExportQuality.BALANCED, ExportQuality.fromSetting(null))
    assertEquals(ExportQuality.BALANCED, ExportQuality.fromSetting("other"))
  }

  @Test
  fun balancedKeepsTheExistingPresetsAndSmallTightensTheTargets() {
    val expected = StickerGeometry.animPresets(2400)
    assertEquals(expected, ExportQuality.BALANCED.animatedPresets(2400))
    assertEquals(expected, ExportQuality.SMALL.animatedPresets(2400))
    assertEquals(50 * 1024, ExportQuality.SMALL.staticTargetBytes)
    assertEquals(240 * 1024, ExportQuality.SMALL.animatedTargetBytes)
  }

  @Test
  fun smoothLowersQualityAndSharpLowersFrameCountFirst() {
    val smooth = ExportQuality.SMOOTH.animatedPresets(1600)
    val sharp = ExportQuality.SHARP.animatedPresets(1600)
    assertTrue(smooth.take(6).all { it.maxFrames == StickerGeometry.MAX_ANIM_FRAMES })
    assertTrue(sharp.take(6).all { it.quality == 74 })
    for (presets in listOf(smooth, sharp)) {
      assertTrue(presets.zipWithNext().all { (a, b) -> b.maxFrames <= a.maxFrames && b.quality <= a.quality })
    }
  }
}
