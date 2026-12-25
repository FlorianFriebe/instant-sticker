package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class EdgeColorsTest {
  private val w = 120
  private val h = 60

  /** Red subject on the left, green background on the right, mixed over six pixels like in a photo. */
  private fun photo(): IntArray = IntArray(w * h) { i ->
    val a = ((63 - i % w) / 6f).coerceIn(0f, 1f)
    val alpha = Math.round(a * 255)
    (alpha shl 24) or (alpha shl 16) or ((255 - alpha) shl 8)
  }

  @Test
  fun takesTheBackgroundColourOutOfTheEdge() {
    val px = photo()
    val before = px[30 * w + 60]
    assertEquals(128, (before shr 8) and 0xFF, 2)
    EdgeColors.apply(px, w, h)
    val after = px[30 * w + 60]
    assertEquals("alpha stays", before ushr 24, after ushr 24)
    assertTrue("green ${(after shr 8) and 0xFF}", ((after shr 8) and 0xFF) < 40)
    assertTrue("red ${(after shr 16) and 0xFF}", ((after shr 16) and 0xFF) > 215)
  }

  @Test
  fun opaquePixelsKeepTheirExactColour() {
    val px = photo()
    EdgeColors.apply(px, w, h)
    assertEquals(0xFFFF0000.toInt(), px[30 * w + 20])
  }

  private fun assertEquals(expected: Int, actual: Int, delta: Int) =
    assertTrue("$actual is not near $expected", kotlin.math.abs(expected - actual) <= delta)
}
