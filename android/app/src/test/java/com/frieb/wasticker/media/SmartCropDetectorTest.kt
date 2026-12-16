/** Checks the detected crop against full-resolution synthetic screenshots. */
package com.frieb.wasticker.media

import android.graphics.BitmapFactory
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import kotlin.math.roundToInt

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SmartCropDetectorTest {
  @Test
  fun whiteAsymmetricFrameIsRemoved() {
    assertCrop("weisser-rand.png", listOf(9, 17, 937, 945))
  }

  @Test
  fun tallScreenshotUsesItsObservedLightGrayFrame() {
    assertCrop("hellgrauer-rand.png", listOf(12, 19, 526, 1105))
  }

  private fun assertCrop(file: String, expected: List<Int>) {
    val bitmap = javaClass.getResourceAsStream("/auto-crop/$file")!!.use { BitmapFactory.decodeStream(it) }
    try {
      val crop = SmartCropDetector.detectFromBitmap(bitmap)
      assertEquals(
        expected,
        listOf(
          (crop.x * bitmap.width).roundToInt(),
          (crop.y * bitmap.height).roundToInt(),
          ((crop.x + crop.width) * bitmap.width).roundToInt(),
          ((crop.y + crop.height) * bitmap.height).roundToInt()
        )
      )
    } finally {
      bitmap.recycle()
    }
  }
}
