package com.frieb.wasticker.render

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Rect
import android.graphics.RectF
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class PaintStrokesTest {
  private fun alphaInMiddle(opacity: Float): Int {
    val bmp = Bitmap.createBitmap(100, 100, Bitmap.Config.ARGB_8888)
    val stroke = PaintStroke(Color.RED, 0.2f, floatArrayOf(0.1f, 0.5f, 0.9f, 0.5f), opacity)
    PaintStrokes.draw(Canvas(bmp), listOf(stroke), 100, 100, Rect(0, 0, 100, 100), RectF(0f, 0f, 100f, 100f))
    return Color.alpha(bmp.getPixel(50, 50))
  }

  @Test
  fun drawsThePenOpaque() {
    assertEquals(255, alphaInMiddle(1f))
  }

  @Test
  fun drawsTheMarkerHalfSeeThrough() {
    val a = alphaInMiddle(0.5f)
    assertTrue("alpha $a", a in 120..135)
  }

  @Test
  fun foldsOpacityIntoTheColour() {
    assertEquals(128, Color.alpha(PaintStrokes.strokeColor(Color.RED, 0.5f)))
    assertEquals(Color.RED and 0x00FFFFFF, PaintStrokes.strokeColor(Color.RED, 0.5f) and 0x00FFFFFF)
  }
}
