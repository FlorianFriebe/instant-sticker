package com.frieb.wasticker.motion

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CutoutDotsTest {
  @Test
  fun startsCoveredAndEndsClear() {
    assertTrue(CutoutDots.covers(0f))
    assertEquals(1f, CutoutDots.size(0.05f, 0f), 0f)
    assertEquals(0f, CutoutDots.size(1f, 2f), 0f)
    var dots = 0
    CutoutDots.forEach(1f, 1000f, 800f, 500f, 400f) { _, _, _ -> dots++ }
    assertEquals(0, dots)
  }

  @Test
  fun fullDotsLeaveNoGap() {
    // Half the diagonal of a cell is the farthest point from a dot's centre.
    assertTrue(CutoutDots.FULL > 0.7072f)
  }

  @Test
  fun dissolvesOutwards() {
    val near = CutoutDots.size(0.4f, 0f)
    val far = CutoutDots.size(0.4f, 0.8f)
    assertTrue("$near < $far", near < far)
    assertFalse(CutoutDots.visible(CutoutDots.size(0.42f, 0f)))
  }
}
