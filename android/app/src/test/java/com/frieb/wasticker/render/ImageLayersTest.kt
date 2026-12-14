package com.frieb.wasticker.render

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.RectF
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class ImageLayersTest {

  @Test
  fun fitsPictureWithoutChangingItsShape() {
    assertEquals(100f to 50f, ImageLayers.fitSize(100f, 100f, 200, 100))
    assertEquals(50f to 100f, ImageLayers.fitSize(100f, 100f, 100, 200))
    assertEquals(0f to 0f, ImageLayers.fitSize(100f, 100f, 0, 10))
  }

  @Test
  fun picturesWithoutUriStayTexts() {
    val text = MemeTextItem("Hallo", MemeTextStyle(), MemeTextBox(0.5f, 0.5f, 0.5f, 0.2f))
    assertEquals(listOf(text), ImageLayers.withPictures(RuntimeEnvironment.getApplication(), listOf(text)))
  }

  @Test
  fun unreadablePictureIsLeftOut() {
    val pic = MemeTextItem("", MemeTextStyle(), MemeTextBox(0.5f, 0.5f, 0.4f, 0.4f), imageUri = "file:///nicht/da.png")
    assertEquals(emptyList<MemeTextItem>(), ImageLayers.withPictures(RuntimeEnvironment.getApplication(), listOf(pic)))
  }

  @Test
  fun rendererDrawsPictureLayerInItsBox() {
    val red = Bitmap.createBitmap(10, 10, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.RED) }
    val item = MemeTextItem("", MemeTextStyle(), MemeTextBox(0.5f, 0.5f, 0.5f, 0.5f), imageUri = "x", image = red)
    val out = Bitmap.createBitmap(100, 100, Bitmap.Config.ARGB_8888)
    StickerFrameRenderer.drawLayers(Canvas(out), RectF(0f, 0f, 100f, 100f), listOf(item), 0f)
    assertEquals(Color.RED, out.getPixel(50, 50))
    assertEquals(0, Color.alpha(out.getPixel(5, 5)))
  }

  @Test
  fun halfOpacityLayerIsSeeThrough() {
    val red = Bitmap.createBitmap(10, 10, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.RED) }
    val item = MemeTextItem(
      "",
      MemeTextStyle(),
      MemeTextBox(0.5f, 0.5f, 0.5f, 0.5f),
      imageUri = "x",
      image = red,
      opacity = 0.5f
    )
    val out = Bitmap.createBitmap(100, 100, Bitmap.Config.ARGB_8888)
    StickerFrameRenderer.drawLayers(Canvas(out), RectF(0f, 0f, 100f, 100f), listOf(item), 0f)
    val alpha = Color.alpha(out.getPixel(50, 50))
    assertEquals(128f, alpha.toFloat(), 2f)
  }
}
