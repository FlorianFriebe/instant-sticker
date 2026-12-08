package com.frieb.wasticker.media

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Test

class SlideshowTest {
  @Test
  fun canvasKeepsShapeOfFirstPhotoWithEvenSides() {
    assertEquals(720 to 404, Slideshow.canvasSize(1920, 1080))
    assertEquals(404 to 720, Slideshow.canvasSize(1080, 1920))
    assertEquals(720 to 720, Slideshow.canvasSize(300, 300))
  }

  @Test
  fun photoFitsWholeAndCentred() {
    // A square photo in a wide canvas: full height, centred sideways.
    assertArrayEquals(floatArrayOf(200f, 0f, 600f, 400f), Slideshow.fitRect(100, 100, 800, 400), 0.01f)
    // A wide photo in a square canvas: full width, centred vertically.
    assertArrayEquals(floatArrayOf(0f, 100f, 400f, 300f), Slideshow.fitRect(200, 100, 400, 400), 0.01f)
  }
}
