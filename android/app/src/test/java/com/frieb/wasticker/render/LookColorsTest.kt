package com.frieb.wasticker.render

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class LookColorsTest {

  @Test
  fun noStepsMeansNoFilter() {
    assertNull(LookColors.matrix(emptyList()))
  }

  @Test
  fun brightnessScalesChannels() {
    val m = LookColors.matrix(listOf(LookOp("brightness", 1.5f)))!!
    assertArrayEquals(intArrayOf(150, 75, 30), LookColors.apply(m, 100, 50, 20))
  }

  @Test
  fun contrastKeepsMidGrey() {
    val m = LookColors.matrix(listOf(LookOp("contrast", 2f)))!!
    val mid = LookColors.apply(m, 128, 128, 128)
    assertEquals(128f, mid[0].toFloat(), 2f)
    assertArrayEquals(intArrayOf(0, 255, 0), LookColors.apply(m, 30, 230, 30))
  }

  @Test
  fun grayscaleMakesChannelsEqual() {
    val m = LookColors.matrix(listOf(LookOp("grayscale", 1f)))!!
    val c = LookColors.apply(m, 200, 40, 90)
    assertEquals(c[0].toFloat(), c[1].toFloat(), 1f)
    assertEquals(c[1].toFloat(), c[2].toFloat(), 1f)
  }

  @Test
  fun saturateOneChangesNothing() {
    val m = LookColors.matrix(listOf(LookOp("saturate", 1f)))!!
    val c = LookColors.apply(m, 200, 40, 90)
    assertEquals(200f, c[0].toFloat(), 1f)
    assertEquals(40f, c[1].toFloat(), 1f)
    assertEquals(90f, c[2].toFloat(), 1f)
  }

  @Test
  fun stepsApplyInOrder() {
    // Brightness 2 then contrast 0 gives mid grey; the other way round gives a lighter grey.
    val a = LookColors.matrix(listOf(LookOp("brightness", 2f), LookOp("contrast", 0f)))!!
    val b = LookColors.matrix(listOf(LookOp("contrast", 0f), LookOp("brightness", 2f)))!!
    assertEquals(127f, LookColors.apply(a, 10, 10, 10)[0].toFloat(), 1f)
    assertEquals(255f, LookColors.apply(b, 10, 10, 10)[0].toFloat(), 1f)
  }

  @Test
  fun strokeCoordinatesFollowTheCrop() {
    // Image 1000 wide, crop 250..750 drawn onto 0..512: x = 0.5 lands in the middle.
    assertEquals(256f, PaintStrokes.mapCoord(0.5f, 1000, 250, 750, 0f, 512f), 0.01f)
    assertEquals(0f, PaintStrokes.mapCoord(0.25f, 1000, 250, 750, 0f, 512f), 0.01f)
    // Width 0.01 of a 1000 px image = 10 px, zoomed ×1.024.
    assertEquals(10.24f, PaintStrokes.strokeWidth(0.01f, 1000, 800, 500, 512f), 0.01f)
  }
}
