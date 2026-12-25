/** The gallery comes back at the picture it was left at. */
package com.frieb.wasticker.gallery

import org.junit.Assert.assertEquals
import org.junit.Test

class GalleryPlaceTest {
  private val ids = List(100) { "m$it" }

  private fun place(
    index: Int,
    offsetPx: Int = -30,
  ) = GalleryPlace(GalleryQuery(), "m$index", index, offsetPx, columns = 4, loadedCount = 100)

  @Test
  fun `same pictures keep place and offset`() {
    assertEquals(40 to -30, place(40).resolve(ids, 4))
  }

  @Test
  fun `new pictures on top move the place along`() {
    assertEquals(43 to -30, place(40).resolve(listOf("a", "b", "c") + ids, 4))
  }

  @Test
  fun `a gallery left at the top stays at the top`() {
    assertEquals(0 to 0, place(0, 0).resolve(listOf("new") + ids, 4))
  }

  @Test
  fun `a deleted picture falls back to its old index within the list`() {
    assertEquals(40 to -30, place(40).resolve(ids - "m40", 4))
    assertEquals(9 to -30, place(40).resolve(List(10) { "x$it" }, 4))
    assertEquals(0 to 0, place(40).resolve(emptyList(), 4))
  }

  @Test
  fun `another column count keeps the picture only`() {
    assertEquals(40 to 0, place(40).resolve(ids, 3))
  }
}
