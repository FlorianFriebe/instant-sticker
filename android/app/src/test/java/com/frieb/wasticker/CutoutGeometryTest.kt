package com.frieb.wasticker

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.hypot

class CutoutGeometryTest {

  @Test
  fun outlineRadiusFollowsBorderThickness() {
    assertEquals(9f, CutoutGeometry.outlineRadius(0), 0f)
    assertEquals(9f, CutoutGeometry.outlineRadius(9), 0f)
    assertEquals(14f, CutoutGeometry.outlineRadius(16), 0f)
  }

  @Test
  fun outlineOffsetsStayWithinRadius() {
    val offsets = CutoutGeometry.outlineOffsets(10f)
    assertEquals(36, offsets.size)
    offsets.forEach { (dx, dy) -> assertTrue(hypot(dx, dy) <= 10.001f) }
    assertTrue(CutoutGeometry.outlineOffsets(0f).isEmpty())
  }

  @Test
  fun alphaBoundsFindsOpaquePixels() {
    val w = 10
    val h = 5
    val px = IntArray(w * h)
    px[1 * w + 2] = 0xFF000000.toInt()
    px[3 * w + 6] = 0x80FFFFFF.toInt()
    px[4 * w + 9] = 0x10FFFFFF // below threshold
    val b = CutoutGeometry.alphaBounds(px, w, h)!!
    assertEquals(0.2f, b.x, 1e-6f)
    assertEquals(0.2f, b.y, 1e-6f)
    assertEquals(0.5f, b.width, 1e-6f)
    assertEquals(0.6f, b.height, 1e-6f)
  }

  @Test
  fun alphaBoundsIsNullForEmptyImage() {
    assertNull(CutoutGeometry.alphaBounds(IntArray(16), 4, 4))
  }

  @Test
  fun paddedGrowsAndClamps() {
    val p = CutoutGeometry.padded(CutoutGeometry.SubjectBounds(0.02f, 0.5f, 0.5f, 0.4f), 0.1f)
    assertEquals(0f, p.x, 1e-6f)
    assertEquals(0.45f, p.y, 1e-6f)
    assertEquals(0.57f, p.width, 1e-6f)
    assertEquals(0.5f, p.height, 1e-6f)
  }
}
