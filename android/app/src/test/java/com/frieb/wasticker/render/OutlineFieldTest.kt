package com.frieb.wasticker.render

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.hypot

class OutlineFieldTest {

  /** A [size]² image with an opaque disc of [r] px in the middle. */
  private fun disc(size: Int, r: Float): IntArray {
    val c = size / 2f
    return IntArray(size * size) { i ->
      val x = i % size + 0.5f
      val y = i / size + 0.5f
      if (hypot(x - c, y - c) <= r) 0xFFFFFFFF.toInt() else 0
    }
  }

  @Test
  fun squaredDistanceIsExact() {
    val w = 9
    val h = 7
    val field = DoubleArray(w * h) { 1e12 }
    field[3 * w + 4] = 0.0
    OutlineField.squaredDistance(field, w, h)
    for (y in 0 until h) {
      for (x in 0 until w) {
        val dx = (x - 4).toDouble()
        val dy = (y - 3).toDouble()
        assertEquals(dx * dx + dy * dy, field[y * w + x], 1e-6)
      }
    }
  }

  @Test
  fun outlineIsRoundAndEvenAllAround() {
    val size = 96
    val cov = OutlineField.coverage(disc(size, 20f), size, size, 8f)
    val c = size / 2f
    // At the same distance from the middle, every direction gets the same coverage.
    for (deg in 0 until 360 step 15) {
      val a = Math.toRadians(deg.toDouble())
      val inside = (c + Math.cos(a) * 24).toInt() + (c + Math.sin(a) * 24).toInt() * size
      val outside = (c + Math.cos(a) * 34).toInt() + (c + Math.sin(a) * 34).toInt() * size
      assertEquals("ring at $deg°", 1f, cov[inside], 0f)
      assertEquals("beyond the ring at $deg°", 0f, cov[outside], 0f)
    }
  }

  @Test
  fun edgeIsSoftNotStepped() {
    val size = 96
    val cov = OutlineField.coverage(disc(size, 20f), size, size, 8f)
    assertTrue("some pixels are partly covered", cov.any { it > 0.05f && it < 0.95f })
  }

  @Test
  fun subjectItselfIsCovered() {
    val size = 64
    val cov = OutlineField.coverage(disc(size, 16f), size, size, 4f)
    assertEquals(1f, cov[32 * size + 32], 0f)
  }

  @Test
  fun noRadiusMeansNoOutline() {
    val size = 32
    assertTrue(OutlineField.coverage(disc(size, 8f), size, size, 0f).all { it == 0f })
  }

  @Test
  fun alphaBytesScaleWithColorAlpha() {
    val bytes = OutlineField.alphaBytes(floatArrayOf(0f, 0.5f, 1f), 200)
    assertEquals(listOf(0, 100, 200), bytes.toList())
  }

  @Test
  fun boxBlurKeepsAFlatImageFlat() {
    val values = FloatArray(25) { 0.4f }
    OutlineField.boxBlur(values, 5, 5, 2)
    values.forEach { assertEquals(0.4f, it, 1e-5f) }
  }
}
