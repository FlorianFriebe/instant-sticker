package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class RegionFinderTest {

  private val white = 0xFFFFFFFF.toInt()
  private val black = 0xFF000000.toInt()
  private val grey = 0xFF808080.toInt()

  private fun image(w: Int, h: Int, bg: Int = white) = IntArray(w * h) { bg }

  private fun fill(px: IntArray, w: Int, l: Int, t: Int, r: Int, b: Int, color: Int) {
    for (y in t until b) for (x in l until r) px[y * w + x] = color
  }

  /** A screen 60×100 with a "GIF" at 20..40 × 40..60 that changes colour every frame. */
  private fun recording(frames: Int, caption: Boolean = false): List<IntArray> =
    (0 until frames).map { i ->
      val px = image(60, 100)
      if (caption) fill(px, 60, 20, 32, 40, 40, black)
      fill(px, 60, 20, 40, 40, 60, if (i % 2 == 0) grey else 0xFFFF6117.toInt())
      px
    }

  @Test
  fun motionBoxFindsTheMovingArea() {
    val box = RegionFinder.motionBox(recording(6), 60, 100)
    assertEquals(RegionFinder.Box(20, 40, 40, 60), box)
  }

  @Test
  fun motionBoxIsNullWhenNothingOrEverythingMoves() {
    val still = (0 until 4).map { image(60, 100) }
    assertNull(RegionFinder.motionBox(still, 60, 100))
    val all = (0 until 4).map { i -> image(60, 100, if (i % 2 == 0) white else black) }
    assertNull(RegionFinder.motionBox(all, 60, 100))
  }

  @Test
  fun motionBoxIgnoresASmallBlinkingClockNextToTheGif() {
    val frames = recording(6).mapIndexed { i, px ->
      fill(px, 60, 0, 0, 8, 4, if (i % 2 == 0) black else white)
      px
    }
    assertEquals(RegionFinder.Box(20, 40, 40, 60), RegionFinder.motionBox(frames, 60, 100))
  }

  /** A screen 90×180: a video across the top [videoHeight] rows, a white sheet, a GIF in it at 20..60 × 120..160. */
  private fun commentSheet(videoHeight: Int, second: Boolean = false): List<IntArray> = (0 until 6).map { i ->
    val on = if (i % 2 == 0) grey else 0xFFFF6117.toInt()
    val px = image(90, 180)
    fill(px, 90, 0, 0, 90, videoHeight, on)
    fill(px, 90, 20, 120, 60, 160, on)
    if (second) fill(px, 90, 20, 84, 44, 108, on)
    px
  }

  @Test
  fun gifInTheCommentsWinsOverTheVideoAbove() {
    val gif = RegionFinder.Box(20, 120, 60, 160)
    for (videoHeight in listOf(40, 80, 112)) {
      val boxes = RegionFinder.motionBoxes(commentSheet(videoHeight), 90, 180)
      assertEquals("video $videoHeight", listOf(gif, RegionFinder.Box(0, 0, 90, videoHeight)), boxes)
    }
  }

  @Test
  fun offersEveryGifAndTheVideoLast() {
    val boxes = RegionFinder.motionBoxes(commentSheet(60, second = true), 90, 180)
    assertEquals(3, boxes.size)
    assertEquals(RegionFinder.Box(20, 120, 60, 160), boxes[0])
    assertEquals(RegionFinder.Box(20, 84, 44, 108), boxes[1])
    assertEquals(0, boxes[2].top)
  }

  @Test
  fun aSingleVideoAtTheTopIsStillFound() {
    val frames = commentSheet(60).map { px -> px.also { fill(it, 90, 20, 120, 60, 160, white) } }
    assertEquals(listOf(RegionFinder.Box(0, 0, 90, 60)), RegionFinder.motionBoxes(frames, 90, 180))
  }

  @Test
  fun growKeepsAStillCaptionAboveTheGif() {
    val frames = recording(4, caption = true)
    val box = RegionFinder.motionBox(frames, 60, 100)
    assertNotNull(box)
    val bg = RegionFinder.backgroundColors(frames[0], 60, 100)
    val grown = RegionFinder.growToBackground(frames[0], 60, 100, box!!, gap = 2, bg = bg)
    assertEquals(RegionFinder.Box(20, 32, 40, 60), grown)
  }

  @Test
  fun tapFindsTheCardAroundThePoint() {
    val px = image(80, 120)
    // A card with a flat area and some content stripes inside, on a white sheet.
    fill(px, 80, 10, 30, 70, 90, grey)
    fill(px, 80, 20, 40, 60, 44, black)
    fill(px, 80, 20, 70, 60, 74, black)
    // A button further down that must not be included.
    fill(px, 80, 10, 100, 70, 110, black)
    val box = RegionFinder.tapBox(px, 80, 120, 40, 55)
    assertEquals(RegionFinder.Box(10, 30, 70, 90), box)
  }

  @Test
  fun backgroundColorsComeFromFullWidthPlainRows() {
    val px = image(40, 40)
    fill(px, 40, 0, 20, 40, 40, black)
    val bg = RegionFinder.backgroundColors(px, 40, 40)
    assertEquals(listOf(white, black), bg)
  }

  @Test
  fun plainRowToleratesNoiseButNotContent() {
    val px = image(50, 2)
    px[10] = 0xFFF8F8F8.toInt()
    assertTrue(RegionFinder.isPlainRow(px, 50, 0, 0, 50))
    fill(px, 50, 0, 1, 10, 2, black)
    assertFalse(RegionFinder.isPlainRow(px, 50, 1, 0, 50))
  }
}
