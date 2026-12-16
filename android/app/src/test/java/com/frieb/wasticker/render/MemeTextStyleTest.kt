package com.frieb.wasticker.render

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
    assertEquals(MemeTextStyle.DEFAULT_OUTLINE_PX, style.outlinePx, 0f)
    assertEquals("MONTAG", style.displayText("Montag"))
  }

  @Test
  fun capsOffKeepsCase() {
    assertEquals("Montag", MemeTextStyle(caps = false).displayText("Montag"))
  }

  @Test
  fun outlinePxIsClampedAndFonts() {
    assertEquals(0f, MemeTextStyle.normalizeOutlinePx(0f), 0f)
    assertEquals(0f, MemeTextStyle.normalizeOutlinePx(-3f), 0f)
    assertEquals(7f, MemeTextStyle.normalizeOutlinePx(7f), 0f)
    assertEquals(MemeTextStyle.MAX_OUTLINE_PX, MemeTextStyle.normalizeOutlinePx(99f), 0f)
    assertEquals(MemeTextStyle.DEFAULT_OUTLINE_PX, MemeTextStyle.normalizeOutlinePx(null), 0f)
    assertEquals(MemeTextStyle.DEFAULT_OUTLINE_PX, MemeTextStyle.normalizeOutlinePx(Float.NaN), 0f)
    assertEquals("serif", MemeTextStyle.normalizeFont("serif"))
    assertEquals("rund", MemeTextStyle.normalizeFont("rund"))
    assertEquals("meme", MemeTextStyle.normalizeFont("comic"))
  }
}

class MemeTextStrokeTest {
  @Test
  fun noOutlineDrawsNoStroke() {
    assertEquals(0f, MemeTextStyle(outlinePx = 0f).strokeWidth(60f, 512f, 512f), 0f)
  }

  @Test
  fun strokeIsTwiceTheOutlineOnTheStickerAndScalesWithTheImage() {
    val style = MemeTextStyle(outlinePx = 4f)
    assertEquals(8f, style.strokeWidth(60f, 512f, 512f), 0.0001f)
    // Same look in a 1024 px preview, and in a wide image the longer side counts.
    assertEquals(16f, style.strokeWidth(120f, 1024f, 512f), 0.0001f)
  }

  @Test
  fun strokeStaysReadableOnSmallText() {
    assertEquals(1.5f, MemeTextStyle(outlinePx = 0.2f).strokeWidth(60f, 512f, 512f), 0f)
    assertEquals(10f, MemeTextStyle(outlinePx = 12f).strokeWidth(20f, 512f, 512f), 0f)
  }
}

class MemeTextBoxTest {
  @Test
  fun clampsPositionAndSize() {
    val box = MemeTextBox(x = -0.2f, y = 1.4f, w = 9f, h = 0f).clamped()
    assertEquals(0f, box.x, 0f)
    assertEquals(1f, box.y, 0f)
    assertEquals(MemeTextBox.MAX_SIZE, box.w, 0f)
    assertEquals(MemeTextBox.MIN_SIZE, box.h, 0f)
  }

  @Test
  fun singleLineIsCentredOnCentre() {
    // One line of size 50: block height 50, baseline sits 0.8 × 50 below the block top.
    assertEquals(
      115f,
      MemeTextBox.firstBaseline(centerY = 100f, lineCount = 1, textSize = 50f, lineHeight = 56f),
      0.001f
    )
  }

  @Test
  fun twoLinesMoveFirstBaselineUp() {
    val one = MemeTextBox.firstBaseline(100f, 1, 50f, 56f)
    val two = MemeTextBox.firstBaseline(100f, 2, 50f, 56f)
    assertEquals(28f, one - two, 0.001f)
  }
}

class MemeTextItemTest {
  private val style = MemeTextStyle()

  @Test
  fun notDistortedLaysOutInItsBox() {
    val item = MemeTextItem("hi", style, MemeTextBox(0.5f, 0.5f, 0.8f, 0.2f))
    assertEquals(TextStretch(0.8f, 0.2f), item.layoutSize())
    assertEquals(TextStretch(1f, 1f), item.stretchScale())
  }

  @Test
  fun distortedScalesFrozenLayoutToBox() {
    val item = MemeTextItem("hi", style, MemeTextBox(0.5f, 0.5f, 1.2f, 0.1f), TextStretch(0.6f, 0.2f))
    assertEquals(TextStretch(0.6f, 0.2f), item.layoutSize())
    assertEquals(2f, item.stretchScale().w, 0.0001f)
    assertEquals(0.5f, item.stretchScale().h, 0.0001f)
  }

  @Test
  fun boxMayBeLargerThanTheSticker() {
    assertEquals(2.5f, MemeTextBox(0.5f, 0.5f, 2.5f, 0.2f).clamped().w, 0f)
  }
}
