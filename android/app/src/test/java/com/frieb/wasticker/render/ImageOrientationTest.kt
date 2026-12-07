package com.frieb.wasticker.render

import android.graphics.Bitmap
import android.graphics.Color
import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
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
}
