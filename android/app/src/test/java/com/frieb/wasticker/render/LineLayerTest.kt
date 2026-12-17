package com.frieb.wasticker.render

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.RectF
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Drawn lines as layers (#307, #310): placed, turned and ordered among the other layers. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class LineLayerTest {

  private val rect = RectF(0f, 0f, 100f, 100f)

  /** A red line straight across the middle of its box. */
  private fun line(box: MemeTextBox, rotation: Float = 0f) = MemeTextItem(
    "",
    MemeTextStyle(),
    box,
    stretch = TextStretch(box.w, box.h),
    rotation = rotation,
    line = LineShape(Color.RED, 0.06f, floatArrayOf(0f, 0.5f, 1f, 0.5f))
  )

  private fun draw(vararg items: MemeTextItem): Bitmap {
    val out = Bitmap.createBitmap(100, 100, Bitmap.Config.ARGB_8888)
    StickerFrameRenderer.drawLayers(Canvas(out), rect, items.toList(), 0f)
    return out
  }

  @Test
  fun drawsLineInItsBox() {
    val out = draw(line(MemeTextBox(0.5f, 0.5f, 0.5f, 0.1f)))
    assertEquals(Color.RED, out.getPixel(50, 50))
    assertEquals(0, Color.alpha(out.getPixel(50, 20)))
    assertEquals(0, Color.alpha(out.getPixel(10, 50)))
  }

  @Test
  fun movedLineFollowsItsBox() {
    val out = draw(line(MemeTextBox(0.3f, 0.5f, 0.4f, 0.1f)))
    assertEquals(Color.RED, out.getPixel(30, 50))
    assertEquals(0, Color.alpha(out.getPixel(70, 50)))
  }

  @Test
  fun turnedLineStandsUpright() {
    val out = draw(line(MemeTextBox(0.5f, 0.5f, 0.5f, 0.1f), rotation = 90f))
    assertEquals(Color.RED, out.getPixel(50, 32))
    assertEquals(0, Color.alpha(out.getPixel(32, 50)))
  }

  @Test
  fun widthGrowsWithTheBox() {
    val small = PaintStrokes.layerLineWidth(0.06f, 100f, 100f, 1f, 1f)
    val big = PaintStrokes.layerLineWidth(0.06f, 100f, 100f, 2f, 2f)
    assertEquals(small * 2f, big, 0.01f)
  }

  @Test
  fun rectangleWidthStaysEqualWhenScaled() {
    val small = line(MemeTextBox(0.5f, 0.5f, 0.4f, 0.4f)).copy(
      line = LineShape(Color.RED, 0.06f, floatArrayOf(), shape = "rect")
    )
    val large = small.copy(box = MemeTextBox(0.5f, 0.5f, 0.8f, 0.8f))
    assertEquals(Color.RED, draw(small).getPixel(50, 30))
    assertEquals(Color.RED, draw(large).getPixel(50, 10))
    assertEquals(0, Color.alpha(draw(small).getPixel(50, 34)))
    assertEquals(0, Color.alpha(draw(large).getPixel(50, 14)))
  }

  @Test
  fun midpointMatchesEditorCurve() {
    assertEquals(6f to 4f, strokeMidpoint(floatArrayOf(0f, 0f, 4f, 8f, 8f, 0f), 2))
  }

  @Test
  fun layerOrderDecidesWhatIsOnTop() {
    val blue = Bitmap.createBitmap(10, 10, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.BLUE) }
    val picture = MemeTextItem("", MemeTextStyle(), MemeTextBox(0.5f, 0.5f, 0.3f, 0.3f), imageUri = "x", image = blue)
    val across = line(MemeTextBox(0.5f, 0.5f, 0.8f, 0.1f))
    assertEquals(Color.RED, draw(picture, across).getPixel(50, 50))
    assertEquals(Color.BLUE, draw(across, picture).getPixel(50, 50))
  }
}
