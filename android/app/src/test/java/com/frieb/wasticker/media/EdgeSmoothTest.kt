package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class EdgeSmoothTest {
  private val w = 40
  private val h = 40

  /** Opaque white square from 10 to 30, transparent around it. */
  private fun square(): IntArray = IntArray(w * h) { i ->
    val x = i % w
    val y = i / w
    if (x in 10 until 30 && y in 10 until 30) 0xFFFFFFFF.toInt() else 0
  }

  private fun alpha(px: IntArray, x: Int, y: Int) = (px[y * w + x] ushr 24) and 0xFF

  @Test
  fun keepsTheMiddleAndTheOutsideAndNeverAddsPixels() {
    val px = square()
    EdgeSmooth.apply(px, w, h, 2)
    assertEquals(255, alpha(px, 20, 20))
    assertEquals(0, alpha(px, 5, 5))
    assertEquals(0, alpha(px, 9, 20))
  }

  @Test
  fun roundsTheCornersWithASoftRamp() {
    val px = square()
    EdgeSmooth.apply(px, w, h, 3)
    assertTrue("corner pixel is shaved", alpha(px, 10, 10) < 128)
    val edge = alpha(px, 10, 20)
    assertTrue("edge is soft, not hard ($edge)", edge in 1..254)
    // Colours stay untouched.
    assertEquals(0xFFFFFF, px[20 * w + 20] and 0xFFFFFF)
  }

  @Test
  fun radiusGrowsWithStrengthAndIsAtLeastOne() {
    assertEquals(1, EdgeSmooth.radiusFor(0, 3000, 2000))
    assertEquals(20, EdgeSmooth.radiusFor(100, 3000, 2000))
    assertTrue(EdgeSmooth.radiusFor(30, 3000, 2000) in 5..7)
  }
}
