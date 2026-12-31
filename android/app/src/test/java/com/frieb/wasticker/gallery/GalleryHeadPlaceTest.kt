/** The filter row scrolls with the pictures, but never jumps or stays half cut off while zooming. */
package com.frieb.wasticker.gallery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class GalleryHeadPlaceTest {
  private val place = GalleryHeadPlace()

  private fun frame(
    scrolled: Int,
    height: Int = 100,
    openShift: Int = 0,
    animate: Boolean = false,
  ) = place.update(scrolled, height, openShift, 16L, animate)

  @Test
  fun scrollsWithThePictures() {
    assertEquals(0f, frame(0), 0f)
    assertEquals(40f, frame(40), 0f)
    assertEquals(100f, frame(900), 0f)
    // Back up it only returns with the first pictures.
    assertEquals(100f, frame(300), 0f)
    assertEquals(30f, frame(30), 0f)
    assertEquals(0f, frame(0), 0f)
  }

  @Test
  fun staysWhileZoomStepsMoveThePictures() {
    frame(0)
    place.hold(visibleTop = 20)
    for (scrolled in listOf(0, 700, 1500, 60, 0, 900)) assertEquals(0f, frame(scrolled), 0f)
    place.release()
    assertEquals(0f, frame(900), 0f)
    // The next scroll takes it along from where it stands.
    assertEquals(30f, frame(930), 0f)
    assertEquals(30f, frame(500), 0f)
    assertEquals(0f, frame(0), 0f)
  }

  @Test
  fun staysAwayUntilTheZoomReachesTheTop() {
    frame(2000)
    place.hold(visibleTop = 20)
    assertEquals(100f, frame(900), 0f)
    assertEquals(100f, frame(100), 0f)
    assertEquals(0f, frame(60), 0f)
    // Once there, it does not vanish again within the same zoom.
    assertEquals(0f, frame(900), 0f)
  }

  @Test
  fun aHalfHiddenRowGlidesFullyIntoView() {
    frame(50)
    place.hold(visibleTop = 20)
    val first = frame(50, animate = true)
    assertTrue(first > 0f && first < 50f)
    assertTrue(place.gliding)
    repeat(40) { frame(50, animate = true) }
    assertEquals(0f, place.shift, 0f)
    assertFalse(place.gliding)
  }

  @Test
  fun whatOnlyTheHeaderCoversCountsAsGone() {
    frame(85)
    place.hold(visibleTop = 20)
    assertEquals(100f, frame(600), 0f)
  }

  @Test
  fun cardsAboveTheFiltersKeepTheirPlace() {
    frame(120, height = 300, openShift = 200)
    place.hold(visibleTop = 20)
    assertEquals(120f, frame(900, height = 300, openShift = 200), 0f)
    place.release()
    assertEquals(230f, frame(1010, height = 300, openShift = 200), 0f)
    place.hold(visibleTop = 20)
    assertEquals(200f, frame(1010, height = 300, openShift = 200), 0f)
  }

  @Test
  fun aHiddenRowStaysHiddenWhenItGrows() {
    frame(900)
    assertEquals(260f, frame(900, height = 260), 0f)
  }
}
