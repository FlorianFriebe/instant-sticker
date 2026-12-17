package com.frieb.wasticker.render

import android.graphics.Bitmap
import android.graphics.Color
import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class ImageOrientationTest {

  /** 3×2 bitmap, red pixel in the top-left corner, rest white. */
  private fun marked(): Bitmap =
    Bitmap.createBitmap(3, 2, Bitmap.Config.ARGB_8888).apply {
      eraseColor(Color.WHITE)
      setPixel(0, 0, Color.RED)
    }

  @Test
  fun normalizesTurns() {
    assertEquals(0, ImageOrientation.normalizeTurns(4))
    assertEquals(3, ImageOrientation.normalizeTurns(-1))
    assertEquals(1, ImageOrientation.normalizeTurns(5))
  }

  @Test
  fun oddTurnsSwapSize() {
    assertEquals(200 to 100, ImageOrientation.orientedSize(100, 200, 1))
    assertEquals(100 to 200, ImageOrientation.orientedSize(100, 200, 2))
  }

  @Test
  fun noChangeReturnsSource() {
    val src = marked()
    assertSame(src, ImageOrientation.transform(src, 0, false))
  }

  @Test
  fun quarterTurnMovesTopLeftToTopRight() {
    val out = ImageOrientation.transform(marked(), 1, false)
    assertEquals(2, out.width)
    assertEquals(3, out.height)
    assertEquals(Color.RED, out.getPixel(1, 0))
  }

  @Test
  fun mirrorMovesTopLeftToTopRight() {
    val out = ImageOrientation.transform(marked(), 0, true)
    assertEquals(Color.RED, out.getPixel(2, 0))
  }

  @Test
  fun mirrorThenTurnMovesTopLeftToBottomRight() {
    // Mirror: (0,0) -> (2,0); turn clockwise on 3×2: (x,y) -> (h-1-y, x) = (1,2).
    val out = ImageOrientation.transform(marked(), 1, true)
    assertEquals(Color.RED, out.getPixel(1, 2))
  }

  @Test
  fun fillScaleGrowsWithTheTilt() {
    assertEquals(1.0, ImageOrientation.fillScale(400, 300, 0.0), 1e-9)
    assertEquals(Math.sqrt(2.0), ImageOrientation.fillScale(100, 100, 45.0), 1e-9)
    assertEquals(ImageOrientation.fillScale(400, 300, 10.0), ImageOrientation.fillScale(400, 300, -10.0), 1e-9)
    // Beyond the ruler counts as the ruler's end.
    assertEquals(ImageOrientation.fillScale(400, 300, 45.0), ImageOrientation.fillScale(400, 300, 80.0), 1e-9)
  }

  @Test
  fun tiltKeepsShapeAndHasNoEmptyCorners() {
    val src = Bitmap.createBitmap(200, 100, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.BLUE) }
    val out = ImageOrientation.tilt(src, 12.0)
    assertEquals(2.0, out.width.toDouble() / out.height, 0.05)
    for ((x, y) in listOf(0 to 0, out.width - 1 to 0, 0 to out.height - 1, out.width - 1 to out.height - 1)) {
      assertEquals(255, Color.alpha(out.getPixel(x, y)))
    }
  }

  @Test
  fun noTiltReturnsSource() {
    val src = marked()
    assertSame(src, ImageOrientation.tilt(src, 0.0))
  }

  @Test
  fun autoStraightenFindsTiltedEdgeAndRejectsSolidImage() {
    val gray = IntArray(100 * 100) { i -> if (i / 100 > 25 + i % 100 / 5) Color.WHITE else Color.BLACK }
    val correction = StraightenAngle.strongest(gray, 100, 100)
    assertTrue(correction != null && kotlin.math.abs(correction + 11) < 4)
    assertEquals(null, StraightenAngle.strongest(IntArray(100 * 100), 100, 100))
    val colors = IntArray(100 * 100) { i ->
      if (i / 100 > 25 + i % 100 / 5) Color.rgb(30, 140, 80) else Color.rgb(30, 90, 180)
    }
    val colorCorrection = StraightenAngle.strongest(colors, 100, 100)
    assertTrue(colorCorrection != null && kotlin.math.abs(colorCorrection + 11) < 4)
  }

  @Test
  fun tiltKeepsTheOriginalSizeWithFilledOrEmptyCorners() {
    val source = Bitmap.createBitmap(100, 100, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.RED) }
    val empty = ImageOrientation.tilt(source, 15.0, "empty")
    val filled = ImageOrientation.tilt(source, 15.0, "fill")
    assertEquals(100, empty.width)
    assertEquals(100, filled.width)
    assertEquals(Color.TRANSPARENT, empty.getPixel(0, 0))
    assertEquals(Color.RED, filled.getPixel(0, 0))
    assertEquals(Color.RED, filled.getPixel(50, 50))
    listOf(source, empty, filled).forEach { it.recycle() }
  }
}
