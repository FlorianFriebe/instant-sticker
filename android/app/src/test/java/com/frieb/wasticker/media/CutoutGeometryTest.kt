package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class CutoutGeometryTest {
  @Test
  fun fastSegmentationScalesTheLongSideWithoutUpsampling() {
    assertEquals(256 to 128, CutoutGeometry.segmentInputSize(540, 270, true))
    assertEquals(64 to 256, CutoutGeometry.segmentInputSize(270, 1080, true))
    assertEquals(200 to 120, CutoutGeometry.segmentInputSize(200, 120, true))
    assertEquals(540 to 270, CutoutGeometry.segmentInputSize(540, 270, false))
    // Full photos too: more pixels cost memory and make no finer mask.
    assertEquals(1024 to 768, CutoutGeometry.segmentInputSize(4000, 3000, false))
  }

  @Test
  fun segmentBoxIsTheCropWithAMargin() {
    // Crop 0.25..0.75 × 0.5..0.75 on 1000×2000, margin 4 % of the crop size.
    val box = CutoutGeometry.segmentBox(1000, 2000, 0.25f, 0.5f, 0.5f, 0.25f)!!
    assertEquals(230, box.left)
    assertEquals(980, box.top)
    assertEquals(540, box.width)
    assertEquals(540, box.height)
  }

  @Test
  fun segmentBoxStaysInsideTheFrame() {
    val box = CutoutGeometry.segmentBox(100, 100, 0f, 0f, 0.5f, 0.5f)!!
    assertEquals(0, box.left)
    assertEquals(0, box.top)
    assertEquals(52, box.width)
  }

  @Test
  fun segmentBoxUsesTheWholeFrameForAFullCrop() {
    assertNull(CutoutGeometry.segmentBox(1000, 1000, 0f, 0f, 1f, 1f))
    assertNull(CutoutGeometry.segmentBox(1000, 1000, 0.01f, 0.01f, 0.98f, 0.98f))
    assertNull(CutoutGeometry.segmentBox(0, 1000, 0.2f, 0.2f, 0.5f, 0.5f))
  }

  @Test
  fun outlineRadiusIsTheKonturValue() {
    assertEquals(0f, CutoutGeometry.outlineRadius(0), 0f)
    assertEquals(0f, CutoutGeometry.outlineRadius(-4), 0f)
    assertEquals(8f, CutoutGeometry.outlineRadius(8), 0f)
    assertEquals(24f, CutoutGeometry.outlineRadius(24), 0f)
    assertEquals(24f, CutoutGeometry.outlineRadius(40), 0f)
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

  @Test
  fun strokePixelsScalesPairsAndDropsOddTail() {
    val px = CutoutGeometry.strokePixels(floatArrayOf(0.5f, 0.25f, 1f, 1f, 0.3f), 200, 100)
    assertEquals(4, px.size)
    assertEquals(100f, px[0], 1e-4f)
    assertEquals(25f, px[1], 1e-4f)
    assertEquals(200f, px[2], 1e-4f)
    assertEquals(100f, px[3], 1e-4f)
  }

  @Test
  fun strokeWidthUsesLongerSide() {
    assertEquals(40f, CutoutGeometry.strokeWidthPx(0.1f, 200, 100), 1e-4f)
    assertEquals(1f, CutoutGeometry.strokeWidthPx(0f, 200, 100), 0f)
  }

  @Test
  fun ringBoundsHaveRoomAndStayInThePicture() {
    val box = CutoutGeometry.ringBounds(floatArrayOf(0.2f, 0.5f, 0.6f, 0f, 0.4f, 0.9f), margin = 0.05f)
    assertEquals(0.15f, box.x, 1e-4f)
    assertEquals(0f, box.y, 1e-4f)
    assertEquals(0.5f, box.width, 1e-4f)
    assertEquals(0.95f, box.height, 1e-4f)
  }
}
