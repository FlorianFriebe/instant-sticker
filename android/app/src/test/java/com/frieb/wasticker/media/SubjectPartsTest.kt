package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Test

class SubjectPartsTest {
  private val solid = IntArray(4) { 0xFF shl 24 }

  @Test
  fun anEnlargedMaskFadesBetweenItsPixelsAndEndsOutside() {
    assertEquals(255, SubjectParts.alphaBetween(solid, 2, 2, 0.5f, 0.5f))
    assertEquals(128, SubjectParts.alphaBetween(solid, 2, 2, -0.5f, 0f))
    assertEquals(0, SubjectParts.alphaBetween(solid, 2, 2, 2f, 0f))
    assertEquals(0, SubjectParts.alphaBetween(solid, 2, 2, 0f, -1f))
  }
}
