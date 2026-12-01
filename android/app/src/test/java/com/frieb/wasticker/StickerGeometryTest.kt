package com.frieb.wasticker

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class StickerGeometryTest {

  private fun layout(
    srcW: Int = 1000,
    srcH: Int = 1000,
    x: Float = 0f,
    y: Float = 0f,
    w: Float = 1f,
    h: Float = 1f,
    radius: Float = 0f,
    border: String = "none",
    borderPx: Int = 0
  ) = StickerGeometry.computeLayout(srcW, srcH, x, y, w, h, radius, border, borderPx)

  // --- computeLayout ---

  @Test
  fun fullSquareCropFillsWholeSticker() {
    val l = layout()
    assertEquals(0, l.srcLeft)
    assertEquals(0, l.srcTop)
    assertEquals(1000, l.srcRight)
    assertEquals(1000, l.srcBottom)
    assertEquals(0f, l.dstLeft, 0.001f)
    assertEquals(0f, l.dstTop, 0.001f)
    assertEquals(512f, l.dstWidth, 0.001f)
    assertEquals(512f, l.dstHeight, 0.001f)
    assertFalse(l.hasBorder)
    assertEquals(0f, l.borderStrokeWidth, 0f)
  }

  @Test
  fun wideCropIsLetterboxedAndCentered() {
    // 1000x500 crop -> 512x256, centered vertically
    val l = layout(srcW = 1000, srcH = 1000, h = 0.5f)
    assertEquals(512f, l.dstWidth, 0.001f)
    assertEquals(256f, l.dstHeight, 0.001f)
    assertEquals(0f, l.dstLeft, 0.001f)
    assertEquals(128f, l.dstTop, 0.001f)
  }

  @Test
  fun tallCropIsPillarboxedAndCentered() {
    val l = layout(srcW = 1080, srcH = 2340, x = 0f, y = 0f, w = 1f, h = 1f)
    assertEquals(512f, l.dstHeight, 0.001f)
    assertEquals(512f * 1080f / 2340f, l.dstWidth, 0.01f)
    assertEquals((512f - l.dstWidth) / 2f, l.dstLeft, 0.001f)
  }

  @Test
  fun cropSourceRectMapsNormalizedCoordinatesToPixels() {
    val l = layout(srcW = 2000, srcH = 1000, x = 0.25f, y = 0.1f, w = 0.5f, h = 0.8f)
    assertEquals(500, l.srcLeft)
    assertEquals(100, l.srcTop)
    assertEquals(1500, l.srcRight)
    assertEquals(900, l.srcBottom)
  }

  @Test
  fun outOfRangeCropIsClampedInsideSource() {
    val l = layout(srcW = 100, srcH = 100, x = 0.9f, y = -1f, w = 3f, h = 0f)
    // width clamps to the remaining 0.1, y to 0, height to the 0.02 minimum
    assertEquals(90, l.srcLeft)
    assertEquals(100, l.srcRight)
    assertEquals(0, l.srcTop)
    assertEquals(2, l.srcBottom)
    assertTrue(l.srcRight > l.srcLeft)
    assertTrue(l.srcBottom > l.srcTop)
  }

  @Test
  fun zeroSizedSourceDoesNotCrash() {
    val l = layout(srcW = 0, srcH = 0)
    assertTrue(l.srcRight > l.srcLeft)
    assertTrue(l.dstWidth >= 4f)
  }

  @Test
  fun borderLeavesMarginForStroke() {
    val l = layout(border = "white", borderPx = 16)
    assertTrue(l.hasBorder)
    assertEquals(16f, l.borderStrokeWidth, 0f)
    // margin = 16/2 + 2 = 10 on each side
    assertEquals(492f, l.dstWidth, 0.001f)
    assertEquals(10f, l.dstLeft, 0.001f)
  }

  @Test
  fun borderWidthIsClampedAndNoneDisablesIt() {
    assertEquals(28f, layout(border = "black", borderPx = 100).borderStrokeWidth, 0f)
    assertEquals(2f, layout(border = "black", borderPx = 1).borderStrokeWidth, 0f)
    assertFalse(layout(border = "none", borderPx = 16).hasBorder)
    assertFalse(layout(border = "white", borderPx = 0).hasBorder)
  }

  @Test
  fun cornerRadiusUsesShortSideAndIsCappedAtHalf() {
    assertEquals(512f * 0.105f, layout(radius = 0.105f).cornerRadius, 0.001f)
    assertEquals(256f, layout(radius = 2f).cornerRadius, 0.001f)
    assertEquals(0f, layout(radius = -1f).cornerRadius, 0f)
    // wide 512x256 frame: radius from the 256 side
    assertEquals(256f * 0.2f, layout(h = 0.5f, radius = 0.2f).cornerRadius, 0.001f)
  }

  // --- memeTextBaseSize ---

  @Test
  fun memeTextSizeScalesAndClamps() {
    assertEquals(512f * 0.145f, StickerGeometry.memeTextBaseSize(512f, 512f, 1f), 0.001f)
    assertEquals(22f, StickerGeometry.memeTextBaseSize(50f, 50f, 1f), 0f)
    assertEquals(84f, StickerGeometry.memeTextBaseSize(512f, 512f, 10f), 0f)
    // scale is clamped to 0.65..1.5 before applying
    assertEquals(
      StickerGeometry.memeTextBaseSize(400f, 400f, 0.65f),
      StickerGeometry.memeTextBaseSize(400f, 400f, 0.1f),
      0f
    )
  }

  // --- wrapLines (1 char = 1 px) ---

  private fun wrap(text: String, maxW: Float) =
    StickerGeometry.wrapLines(text, maxW) { it.length.toFloat() }

  @Test
  fun shortTextStaysOnOneLine() {
    assertEquals(listOf("HELLO WORLD"), wrap("HELLO WORLD", 20f))
  }

  @Test
  fun singleLongWordIsNotSplit() {
    assertEquals(listOf("SUPERCALIFRAGILISTIC"), wrap("SUPERCALIFRAGILISTIC", 5f))
  }

  @Test
  fun longTextWrapsIntoTwoLines() {
    assertEquals(listOf("AAA BBB", "CCC"), wrap("AAA BBB CCC", 7f))
  }

  @Test
  fun everythingAfterFirstLineGoesOnSecondLine() {
    assertEquals(listOf("AAA", "BBB CCC DDD"), wrap("AAA BBB CCC DDD", 4f))
  }

  // --- subsampleFrames ---

  @Test
  fun subsampleKeepsShortListsUnchanged() {
    val frames = listOf("a" to 100, "b" to 100)
    assertSame(frames, StickerGeometry.subsampleFrames(frames, 5))
    assertSame(frames, StickerGeometry.subsampleFrames(frames, 1))
  }

  @Test
  fun subsamplePicksEvenlyAndSpreadsDuration() {
    val frames = (0 until 10).map { "f$it" to 50 }
    val out = StickerGeometry.subsampleFrames(frames, 5)
    assertEquals(listOf("f0", "f2", "f4", "f6", "f8"), out.map { it.first })
    // 500 ms total over 5 frames
    assertTrue(out.all { it.second == 100 })
  }

  @Test
  fun subsampleDurationIsClamped() {
    val frames = (0 until 100).map { it to 1 }
    val out = StickerGeometry.subsampleFrames(frames, 10)
    // total clamps up to 100 ms -> 10 ms per frame -> clamped to 24
    assertTrue(out.all { it.second == 24 })
  }

  // --- timing ---

  @Test
  fun speedIsClamped() {
    assertEquals(0.4f, StickerGeometry.clampSpeed(0.1f), 0f)
    assertEquals(2.5f, StickerGeometry.clampSpeed(9f), 0f)
    assertEquals(1.5f, StickerGeometry.clampSpeed(1.5f), 0f)
  }

  @Test
  fun speedAdjustedDurationScalesAndClamps() {
    assertEquals(50, StickerGeometry.speedAdjustedDurationMs(100, 2f))
    assertEquals(200, StickerGeometry.speedAdjustedDurationMs(100, 0.5f))
    assertEquals(20, StickerGeometry.speedAdjustedDurationMs(10, 2.5f))
    assertEquals(10_000, StickerGeometry.speedAdjustedDurationMs(9_000, 0.4f))
  }

  @Test
  fun previewFrameDurationAveragesAndClamps() {
    assertEquals(100, StickerGeometry.previewFrameDurationMs(listOf(100, 100, 100, 100), 1f))
    assertEquals(50, StickerGeometry.previewFrameDurationMs(listOf(100, 100, 100, 100), 2f))
    // total is raised to at least 300 ms
    assertEquals(150, StickerGeometry.previewFrameDurationMs(listOf(10, 10), 1f))
    assertEquals(33, StickerGeometry.previewFrameDurationMs(List(40) { 10 }, 2.5f))
    assertEquals(500, StickerGeometry.previewFrameDurationMs(listOf(5_000), 1f))
  }

  @Test
  fun thumbnailIndicesSpanFirstToLastFrame() {
    val idx = (0 until 8).map { StickerGeometry.thumbnailFrameIndex(it, 8, 30) }
    assertEquals(0, idx.first())
    assertEquals(29, idx.last())
    assertEquals(idx.sorted(), idx)
    assertEquals(0, StickerGeometry.thumbnailFrameIndex(0, 1, 1))
  }

  // --- isGifHeader ---

  @Test
  fun gifHeaderDetection() {
    assertTrue(StickerGeometry.isGifHeader("GIF89a....".toByteArray(Charsets.US_ASCII)))
    assertTrue(StickerGeometry.isGifHeader("GIF87a".toByteArray(Charsets.US_ASCII)))
    assertFalse(StickerGeometry.isGifHeader("RIFF....WEBP".toByteArray(Charsets.US_ASCII)))
    assertFalse(StickerGeometry.isGifHeader("GIF".toByteArray(Charsets.US_ASCII)))
  }
}
