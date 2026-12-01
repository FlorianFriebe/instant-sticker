package com.frieb.wasticker

import org.junit.Assert.assertEquals
import org.junit.Test

class MemeTextStyleTest {
  @Test
  fun parsesRgbAndArgbHex() {
    assertEquals(0xFFFF6117.toInt(), StickerColors.parseHex("#FF6117", 0))
    assertEquals(0xFFFF6117.toInt(), StickerColors.parseHex("ff6117", 0))
    assertEquals(0x80FFFFFF.toInt(), StickerColors.parseHex("#80FFFFFF", 0))
  }

  @Test
  fun invalidHexFallsBack() {
    assertEquals(7, StickerColors.parseHex(null, 7))
    assertEquals(7, StickerColors.parseHex("", 7))
    assertEquals(7, StickerColors.parseHex("#FFF", 7))
    assertEquals(7, StickerColors.parseHex("#GG6117", 7))
  }

  @Test
  fun defaultsMatchClassicMemeLook() {
    val style = MemeTextStyle()
    assertEquals(MemeTextStyle.WHITE, style.color)
    assertEquals(MemeTextStyle.BLACK, style.outlineColor)
    assertEquals(MemeTextStyle.OUTLINE_THICK, style.outlineRatio, 0f)
    assertEquals("MONTAG", style.displayText("Montag"))
  }

  @Test
  fun capsOffKeepsCase() {
    assertEquals("Montag", MemeTextStyle(caps = false).displayText("Montag"))
  }

  @Test
  fun outlineLevelsAndFonts() {
    assertEquals(0f, MemeTextStyle.outlineRatioFor("none"), 0f)
    assertEquals(MemeTextStyle.OUTLINE_THIN, MemeTextStyle.outlineRatioFor("thin"), 0f)
    assertEquals(MemeTextStyle.OUTLINE_MEDIUM, MemeTextStyle.outlineRatioFor("medium"), 0f)
    assertEquals(MemeTextStyle.OUTLINE_THICK, MemeTextStyle.outlineRatioFor(null), 0f)
    assertEquals("serif", MemeTextStyle.normalizeFont("serif"))
    assertEquals("meme", MemeTextStyle.normalizeFont("comic"))
  }
}
