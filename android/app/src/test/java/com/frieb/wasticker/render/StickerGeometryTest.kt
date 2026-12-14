package com.frieb.wasticker.render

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

  // --- wrapText (1 char = 1 px) ---

  private fun wrap(text: String, maxW: Float) =
    StickerGeometry.wrapText(text, maxW) { it.length.toFloat() }

  @Test
  fun shortTextStaysOnOneLine() {
    assertEquals(listOf("HELLO WORLD"), wrap("HELLO WORLD", 20f))
  }

  @Test
  fun singleLongWordIsNotSplit() {
    assertEquals(listOf("SUPERCALIFRAGILISTIC"), wrap("SUPERCALIFRAGILISTIC", 5f))
  }

  @Test
  fun longTextWrapsOverAsManyLinesAsNeeded() {
    assertEquals(listOf("AAA", "BBB", "CCC", "DDD"), wrap("AAA BBB CCC DDD", 4f))
    assertEquals(listOf("AAA BBB", "CCC"), wrap("AAA BBB CCC", 7f))
  }

  @Test
  fun manualLineBreaksAreKept() {
    assertEquals(listOf("AAA", "BBB"), wrap("AAA\nBBB", 20f))
    assertEquals(listOf("AAA", "", "BBB"), wrap("AAA\n\nBBB", 20f))
  }

  // --- fitText (width = chars × size) ---

  private fun fit(text: String, w: Float, h: Float) =
    StickerGeometry.fitText(text, w, h) { line, size -> line.length * size }

  @Test
  fun fitTextFillsTheLimitingSide() {
    // 5 chars in 100 wide: width allows size 20; height 200 allows ~178 -> width wins.
    val wide = fit("HELLO", 100f, 200f)
    assertEquals(20f, wide.size, 0.05f)
    assertEquals(listOf("HELLO"), wide.lines)
    // Height 11.2 allows size 10 for one line.
    assertEquals(10f, fit("HELLO", 100f, 11.2f).size, 0.05f)
  }

  @Test
  fun narrowBoxWrapsAndGrowsText() {
    // "AB CD" in a square box: two lines of 2 chars are larger than one line of 5.
    val result = fit("AB CD", 100f, 100f)
    assertEquals(listOf("AB", "CD"), result.lines)
    assertTrue(result.size > 100f / 5f)
    assertTrue(result.lines.size * result.size * MemeTextBox.LINE_HEIGHT <= 100f)
  }

  @Test
  fun fitTextNeverGoesBelowMinimum() {
    assertEquals(6f, fit("TOO LONG FOR THIS", 1f, 1f).size, 0f)
  }

  // --- playback ---
  @Test
  fun bouncePlaysForwardThenBackwardWithoutRepeatingTheEnds() {
    assertEquals(listOf(1, 2, 3, 4, 3, 2), StickerGeometry.playbackFrames(listOf(1, 2, 3, 4), "bounce"))
  }

  @Test
  fun loopOnceAndShortClipsKeepTheirFrames() {
    assertEquals(listOf(1, 2, 3), StickerGeometry.playbackFrames(listOf(1, 2, 3), "loop"))
    assertEquals(listOf(1, 2, 3), StickerGeometry.playbackFrames(listOf(1, 2, 3), "once"))
    assertEquals(listOf(1, 2, 3), StickerGeometry.playbackFrames(listOf(1, 2, 3), null))
    assertEquals(listOf(1, 2), StickerGeometry.playbackFrames(listOf(1, 2), "bounce"))
    assertEquals(listOf(3, 2, 1), StickerGeometry.playbackFrames(listOf(1, 2, 3), "loop", reverse = true))
    assertEquals(listOf(4, 3, 2, 1, 2, 3), StickerGeometry.playbackFrames(listOf(1, 2, 3, 4), "bounce", reverse = true))
  }

  @Test
  fun onlyOncePlaysASingleTime() {
    assertEquals(1, StickerGeometry.loopCountFor("once"))
    assertEquals(0, StickerGeometry.loopCountFor("loop"))
    assertEquals(0, StickerGeometry.loopCountFor("bounce"))
    assertEquals(0, StickerGeometry.loopCountFor(null))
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
    // 10 ms per kept frame -> clamped up to MIN_FRAME_MS
    assertTrue(out.all { it.second == StickerGeometry.MIN_FRAME_MS })
  }

  @Test
  fun subsampleKeepsOriginalTimingAndTotal() {
    // A GIF with a long pause in the middle: the pause frame must keep its length.
    val frames = listOf("a" to 50, "b" to 50, "pause" to 1000, "c" to 50, "d" to 50, "e" to 50)
    val out = StickerGeometry.subsampleFrames(frames, 4)
    assertEquals(frames.sumOf { it.second }, out.sumOf { it.second })
    assertTrue(out.map { it.first }.contains("pause"))
    assertTrue(out.first { it.first == "pause" }.second >= 1000)
  }

  @Test
  fun subsampleDropsFramesEvenly() {
    // 60 frames at 33 ms down to 40: gaps between kept frames differ by at most one frame.
    val frames = (0 until 60).map { it to 33 }
    val out = StickerGeometry.subsampleFrames(frames, 40)
    val gaps = out.map { it.first }.zipWithNext { a, b -> b - a }
    assertTrue(gaps.maxOrNull()!! - gaps.minOrNull()!! <= 1)
    assertEquals(60 * 33, out.sumOf { it.second })
  }

  // --- duplicate frames ---

  @Test
  fun mergeDuplicatesAddsUpDurations() {
    val frames = listOf("a" to 40, "a" to 40, "b" to 40, "b" to 40, "b" to 40, "c" to 40)
    val (kept, dropped) = StickerGeometry.mergeDuplicateFrames(frames) { x, y -> x == y }
    assertEquals(listOf("a" to 80, "b" to 120, "c" to 40), kept)
    assertEquals(3, dropped.size)
  }

  @Test
  fun mergeDuplicatesKeepsAStillImageAnimated() {
    val frames = listOf("a" to 100, "a" to 100, "a" to 100)
    val (kept, dropped) = StickerGeometry.mergeDuplicateFrames(frames) { x, y -> x == y }
    assertSame(frames, kept)
    assertTrue(dropped.isEmpty())
  }

  @Test
  fun samplesToleranceIgnoresNoiseButNotMotion() {
    val a = IntArray(100) { 0xFF808080.toInt() }
    val noisy = a.copyOf().also {
      it[3] = 0xFF848080.toInt()
      it[50] = 0xFF807C80.toInt()
    }
    assertTrue(StickerGeometry.samplesNearlyEqual(a, noisy))
    val moved = a.copyOf().also { for (i in 0 until 5) it[i] = 0xFFFFFFFF.toInt() }
    assertTrue(!StickerGeometry.samplesNearlyEqual(a, moved))
  }

  // --- encode presets ---

  @Test
  fun presetsLowerQualityBeforeFrames() {
    val presets = StickerGeometry.animPresets(3_000)
    // All frames are kept until the quality is down to 44.
    assertTrue(presets.takeWhile { it.maxFrames == StickerGeometry.MAX_ANIM_FRAMES }.any { it.quality <= 44 })
    // Every step shrinks.
    presets.zipWithNext { a, b -> assertTrue(b.maxFrames <= a.maxFrames && b.quality <= a.quality) }
  }

  @Test
  fun presetsKeepSmoothFrameRateBeforeLastResort() {
    // 3 s at 15 fps = 45 frames: no step before the last-resort ones goes below that.
    val presets = StickerGeometry.animPresets(3_000)
    val smooth = presets.filter { it.quality >= 30 && it.maxFrames > 26 }
    assertTrue(smooth.all { it.maxFrames >= 45 })
    assertEquals(12, presets.last().maxFrames)
  }

  @Test
  fun videoReadsUpTo30FramesPerSecond() {
    assertEquals(30, StickerGeometry.videoFrameCount(1_000, 60))
    assertEquals(60, StickerGeometry.videoFrameCount(4_000, 60))
    assertEquals(4, StickerGeometry.videoFrameCount(50, 60))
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

  // --- snapNearSquare (Auto crop) ---

  @Test
  fun nearSquareGifSnapsToExactSquare() {
    // A 480×498 GIF: unsnapped, the sticker gets thin transparent strips left and right.
    val before = layout(srcW = 480, srcH = 498)
    assertTrue(before.dstLeft > 4f)

    val c = StickerGeometry.snapNearSquare(StickerGeometry.NormCrop(0f, 0f, 1f, 1f), 480, 498)
    assertEquals(c.width * 480, c.height * 498, 0.01f)
    assertEquals(9f / 498f, c.y, 0.0001f)
    val after = layout(srcW = 480, srcH = 498, x = c.x, y = c.y, w = c.width, h = c.height)
    assertEquals(0f, after.dstLeft, 0.001f)
    assertEquals(0f, after.dstTop, 0.001f)
    assertEquals(512f, after.dstWidth, 0.001f)
    assertEquals(512f, after.dstHeight, 0.001f)
  }

  @Test
  fun detectedPreviewTooWideLosesSideMarginsCentered() {
    // Preview on a 1080×2340 screenshot detected 10 px too wide on each side.
    val c = StickerGeometry.snapNearSquare(
      StickerGeometry.NormCrop(270f / 1080f, 900f / 2340f, 560f / 1080f, 540f / 2340f),
      1080,
      2340
    )
    assertEquals(280f, c.x * 1080, 0.05f)
    assertEquals(540f, c.width * 1080, 0.05f)
    assertEquals(900f, c.y * 2340, 0.05f)
    assertEquals(540f, c.height * 2340, 0.05f)
  }

  @Test
  fun clearlyNonSquareCropStaysUntouched() {
    val portrait = StickerGeometry.NormCrop(0f, 0f, 1f, 1f)
    assertSame(portrait, StickerGeometry.snapNearSquare(portrait, 800, 1000))
    val wide = StickerGeometry.NormCrop(0.1f, 0.2f, 0.5f, 0.1f)
    assertSame(wide, StickerGeometry.snapNearSquare(wide, 1080, 2340))
  }

  @Test
  fun exactSquareStaysSquare() {
    val c = StickerGeometry.snapNearSquare(StickerGeometry.NormCrop(0f, 0f, 1f, 1f), 1000, 1000)
    assertEquals(0f, c.x, 0f)
    assertEquals(0f, c.y, 0f)
    assertEquals(1f, c.width, 0f)
    assertEquals(1f, c.height, 0f)
  }

  @Test
  fun pictureRectMapsTheWholePictureOntoTheSticker() {
    // Right half of a 200x100 picture drawn into 0..512 x 0..512.
    val r = StickerGeometry.pictureRect(200, 100, floatArrayOf(100f, 0f, 200f, 100f), floatArrayOf(0f, 0f, 512f, 512f))
    assertEquals(-512f, r[0], 0.01f)
    assertEquals(0f, r[1], 0.01f)
    assertEquals(512f, r[2], 0.01f)
    assertEquals(512f, r[3], 0.01f)
  }
}
