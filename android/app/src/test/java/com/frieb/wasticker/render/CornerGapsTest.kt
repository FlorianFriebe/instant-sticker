package com.frieb.wasticker.render

import com.frieb.wasticker.render.CornerGaps.argb
import com.frieb.wasticker.render.CornerGaps.distance
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** #316: finding the empty wedges and strips, and the four fill kinds on plain pixel arrays. */
class CornerGapsTest {
  private val size = 256
  private val black = argb(255, 0, 0, 0)
  private val blue = argb(255, 0, 0, 255)

  private fun picture(x: Int, y: Int) = argb(255, 200, (x * 255) / size, (y * 255) / size)

  /** A picture with rounded top corners (radius 40) on black, as left by a TikTok screenshot. */
  private fun rounded(r: Int = 40): IntArray = IntArray(size * size) { i ->
    val x = i % size
    val y = i / size
    val cx = if (x < r) {
      r
    } else if (x >= size - r) {
      size - 1 - r
    } else {
      x
    }
    val inside = y >= r || (x - cx) * (x - cx) + (y - r) * (y - r) <= r * r
    if (inside) picture(x, y) else black
  }

  private fun options(mode: String, soft: Float = 12f) = CornerFill.Options(
    mode = mode,
    softnessPx = soft,
    color = blue,
    corners = 15
  )

  @Test
  fun detectsTheRoundedCornersOnly() {
    val found = CornerGaps.detect(rounded(), size, size)
    assertEquals(0b0011, found.corners)
    assertEquals(false, found.sides)
  }

  /** Three outermost picture edges match the backdrop; the interior still has a visible arc. */
  private fun mixedContrast(corners: Int, background: Int): IntArray {
    val nearBackground = if (CornerGaps.red(background) > 128) 245 else 10
    val near = argb(255, nearBackground, nearBackground, nearBackground)
    val radii = intArrayOf(40, 43, 35, 47)
    return IntArray(size * size) { i ->
      val x = i % size
      val y = i / size
      val c = if (y < size / 2) {
        if (x < size / 2) 0 else 1
      } else {
        if (x < size / 2) 3 else 2
      }
      val lx = if (c == 1 || c == 2) size - 1 - x else x
      val ly = if (c >= 2) size - 1 - y else y
      val r = radii[c]
      val selected = corners and (1 shl c) != 0
      when {
        selected && lx < r && ly < r && (lx - r) * (lx - r) + (ly - r) * (ly - r) > r * r -> background
        selected && c != 0 && (lx == 0 || ly == 0) -> near
        else -> argb(255, 160, 100, 170)
      }
    }
  }

  @Test
  fun detectsEveryCornerEvenWhenPictureEdgesMatchTheBackdrop() {
    for (background in listOf(black, argb(255, 255, 255, 255))) {
      // Previously all four gaps on this fixture produced mask 1 instead of 15.
      for (corners in 0..15) {
        val input = mixedContrast(corners, background)
        assertEquals("mask $corners backdrop $background", corners, CornerGaps.detect(input, size, size).corners)
      }
    }
  }

  @Test
  fun fillsExactlyTheSelectedCornersWithMixedContrast() {
    val input = mixedContrast(15, black)
    val indices = listOf(0, size - 1, size * size - 1, (size - 1) * size)
    for (corners in 0..15) {
      val out = CornerFill.apply(input, size, size, options("color", 0f).copy(corners = corners))
      for ((c, index) in indices.withIndex()) {
        assertEquals(if (corners and (1 shl c) != 0) blue else black, out[index])
      }
      assertEquals(input[size / 2 * size + size / 2], out[size / 2 * size + size / 2])
    }
  }

  @Test
  fun offLeavesThePictureAlone() {
    val input = rounded()
    assertTrue(CornerFill.apply(input, size, size, options("off")).contentEquals(input))
  }

  @Test
  fun colourFillsTheGapExactly() {
    val out = CornerFill.apply(rounded(), size, size, options("color"))
    assertEquals(blue, out[0])
    assertEquals(blue, out[size - 1])
    // The middle of the picture is untouched.
    assertEquals(picture(128, 128), out[128 * size + 128])
  }

  @Test
  fun blurHidesTheWedgeAndHasNoHardEdgeAtTwelvePixels() {
    val hard = CornerFill.apply(rounded(), size, size, options("blur", 0f))
    val soft = CornerFill.apply(rounded(), size, size, options("blur", 12f))
    // No black left in the corner.
    assertTrue(distance(soft[0], black) > 100)
    // At 0 px the picture keeps its own pixels right next to the gap: a visible step.
    val step = { px: IntArray -> (1 until 30).maxOf { d -> distance(px[d * size + d], px[(d + 1) * size + d + 1]) } }
    assertTrue(step(soft) <= step(hard))
    // Far from the gap the picture stays exactly as it was.
    assertEquals(picture(128, 128), soft[128 * size + 128])
  }

  @Test
  fun extendContinuesTheEdgePixels() {
    val out = CornerFill.apply(rounded(), size, size, options("extend", 0f))
    // The pixel at the very corner takes the colour of the nearest picture pixels (red family).
    assertTrue(distance(out[0], picture(12, 12)) < 60)
  }

  @Test
  fun findsAnEvenSideStrip() {
    val input = IntArray(size * size) { i ->
      if (i / size <
        10
      ) {
        argb(255, 255, 255, 255)
      } else {
        picture(i % size, i / size)
      }
    }
    assertEquals(10, CornerGaps.sideStrip(input, size, size, 0))
    assertEquals(0, CornerGaps.sideStrip(input, size, size, 2))
    val filled = CornerFill.apply(input, size, size, options("color", 0f).copy(corners = 0, sides = true))
    assertEquals(blue, filled[5 * size + 100])
    assertEquals(picture(100, 100), filled[100 * size + 100])
  }

  @Test
  fun randColourIsTheMeanNextToTheGap() {
    val input = rounded()
    val out = CornerFill.apply(input, size, size, options("color", 0f).copy(edgeColor = true, corners = 1))
    assertTrue(distance(out[0], argb(255, 200, 20, 20)) < 60)
  }

  @Test
  fun depthReachesDeepIntoTheMiddleAndWorksOnUnroundedFrames() {
    val shallow = CornerFill.apply(rounded(), size, size, options("color", 20f).copy(depthPct = 0f))
    val deep = CornerFill.apply(rounded(), size, size, options("color", 80f).copy(depthPct = 100f))
    val probe = 90 * size + 90
    // With 0 depth the interior pixel stays untouched; at 100% depth the blend visibly reaches it.
    assertEquals(picture(90, 90), shallow[probe])
    assertTrue(distance(deep[probe], picture(90, 90)) > 15)

    // Even when a video frame has no auto-detected rounded corner, depthPct > 0 still blends the selected corner.
    val plain = IntArray(size * size) { i -> picture(i % size, i / size) }
    val blendedPlain = CornerFill.apply(plain, size, size, options("color", 60f).copy(depthPct = 80f, corners = 1))
    assertEquals(blue, blendedPlain[0])
    assertTrue(distance(blendedPlain[30 * size + 30], picture(30, 30)) > 20)
    // Unselected bottom-right corner stays untouched.
    assertEquals(picture(size - 1, size - 1), blendedPlain[size * size - 1])
  }
}
