package com.frieb.wasticker.media

import android.graphics.Bitmap
import android.graphics.Color
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class ColorSamplerTest {

  /** 10×10, left half red, right half blue. */
  private fun halves(): Bitmap =
    Bitmap.createBitmap(10, 10, Bitmap.Config.ARGB_8888).apply {
      for (y in 0 until 10) for (x in 0 until 10) setPixel(x, y, if (x < 5) Color.RED else Color.BLUE)
    }

  @Test
  fun readsTheColourUnderThePoint() {
    assertEquals("#FF0000", ColorSampler.averageHex(halves(), 0.1, 0.5, 1))
    assertEquals("#0000FF", ColorSampler.averageHex(halves(), 0.9, 0.5, 1))
  }

  @Test
  fun averagesAcrossAnEdge() {
    // x = 0.5 -> pixel 4; neighbours 3, 4 (red) and 5 (blue).
    assertEquals("#AA0055", ColorSampler.averageHex(halves(), 0.5, 0.5, 1))
  }

  @Test
  fun staysInsideAndIgnoresTransparency() {
    val bmp = Bitmap.createBitmap(4, 4, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.TRANSPARENT) }
    bmp.setPixel(0, 0, Color.GREEN)
    assertEquals("#00FF00", ColorSampler.averageHex(bmp, -1.0, -1.0, 1))
    assertEquals("#FFFFFF", ColorSampler.averageHex(bmp, 1.0, 1.0, 1))
  }
}
