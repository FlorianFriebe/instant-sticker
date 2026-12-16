package com.frieb.wasticker.render

import com.frieb.wasticker.render.StickerGeometry.AnimPreset

/** Chooses the order and size target of attempts to fit a sticker into WhatsApp's limits. */
enum class ExportQuality(val setting: String, val staticTargetBytes: Int, val animatedTargetBytes: Int) {
  SMOOTH("smooth", 98 * 1024, 490 * 1024),
  BALANCED("balanced", 98 * 1024, 490 * 1024),
  SHARP("sharp", 98 * 1024, 490 * 1024),
  SMALL("small", 50 * 1024, 240 * 1024);

  fun animatedPresets(totalMs: Int): List<AnimPreset> {
    val normal = StickerGeometry.animPresets(totalMs)
    val maxFrames = StickerGeometry.MAX_ANIM_FRAMES
    return when (this) {
      BALANCED, SMALL -> normal
      SMOOTH -> {
        val full = listOf(74, 58, 44, 38, 34, 30).map { AnimPreset(maxFrames, it) }
        full + normal.filter { it.maxFrames < maxFrames && it.quality <= 30 }
      }
      SHARP -> {
        val sharp = listOf(maxFrames, 50, 38, 26, 18, 12).map { AnimPreset(it, 74) }
        sharp + listOf(58, 38, 18).map { AnimPreset(12, it) }
      }
    }
  }

  companion object {
    const val KEY = "exportQuality"
    fun fromSetting(value: String?): ExportQuality = entries.firstOrNull { it.setting == value } ?: BALANCED
  }
}
