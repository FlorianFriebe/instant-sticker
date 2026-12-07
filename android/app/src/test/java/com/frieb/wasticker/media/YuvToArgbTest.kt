package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Test

class YuvToArgbTest {

  /** A frame of one colour with [pixelStride] 2 chroma (NV12-like, as most decoders give). */
  private fun frame(
    w: Int,
    h: Int,
    y: Int,
    u: Int,
    v: Int,
    pixelStride: Int
  ): Triple<YuvToArgb.Plane, YuvToArgb.Plane, YuvToArgb.Plane> {
    val yPlane = YuvToArgb.Plane(ByteArray(w * h) { y.toByte() }, w, 1)
    val uvRow = (w / 2) * pixelStride
    val uPlane = YuvToArgb.Plane(ByteArray(uvRow * h / 2) { u.toByte() }, uvRow, pixelStride)
    val vPlane = YuvToArgb.Plane(ByteArray(uvRow * h / 2) { v.toByte() }, uvRow, pixelStride)
    return Triple(yPlane, uPlane, vPlane)
  }

  private fun rgb(c: Int) = Triple((c shr 16) and 0xFF, (c shr 8) and 0xFF, c and 0xFF)

  @Test
  fun whiteAndBlackMapToTheFullRange() {
    val (y, u, v) = frame(4, 4, 235, 128, 128, 2)
    assertEquals(0xFFFFFFFF.toInt(), YuvToArgb.convert(y, u, v, 0, 0, 4, 4)[0])
    val (y2, u2, v2) = frame(4, 4, 16, 128, 128, 1)
    assertEquals(0xFF000000.toInt(), YuvToArgb.convert(y2, u2, v2, 0, 0, 4, 4)[5])
  }

  @Test
  fun pureRedComesOutRed() {
    // BT.601 limited range red: Y 81, U 90, V 240.
    val (y, u, v) = frame(2, 2, 81, 90, 240, 2)
    val (r, g, b) = rgb(YuvToArgb.convert(y, u, v, 0, 0, 2, 2)[0])
    assertEquals(255, r, 3)
    assertEquals(0, g, 3)
    assertEquals(0, b, 3)
  }

  @Test
  fun stepAndCropShrinkTheOutput() {
    val (y, u, v) = frame(8, 8, 128, 128, 128, 2)
    val out = YuvToArgb.convert(y, u, v, 2, 2, 6, 4, step = 2)
    assertEquals(3 * 2, out.size)
    assertEquals(3, YuvToArgb.outSize(6, 2))
  }

  private fun assertEquals(expected: Int, actual: Int, tolerance: Int) {
    org.junit.Assert.assertTrue(
      "expected $expected±$tolerance but was $actual",
      kotlin.math.abs(expected - actual) <= tolerance
    )
  }
}
