package com.frieb.wasticker.render

import android.graphics.Bitmap
import android.graphics.Color
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * Renders real 512×512 sticker frames (Robolectric native graphics) and checks pixels:
 * corners, frame, letterboxing and cut-outs. Guards refactors of WebpStickerEngine.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class WebpStickerEngineRenderTest {

  private val red = Color.rgb(220, 30, 40)

  private fun source(w: Int, h: Int): Bitmap =
    Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).apply { eraseColor(red) }

  private fun spec(
    radius: Float = 0f,
    border: String = "none",
    borderPx: Int = 0,
    cutout: Boolean = false
  ) = WebpStickerEngine.CropStyleSpec(
    cropX = 0f,
    cropY = 0f,
    cropWidth = 1f,
    cropHeight = 1f,
    cornerRadiusRatio = radius,
    borderStyle = border,
    borderWidthPx = borderPx,
    cutout = cutout
  )

  private fun render(src: Bitmap, spec: WebpStickerEngine.CropStyleSpec): Bitmap =
    StickerFrameRenderer.renderCroppedStickerFrame(src, spec)

  private fun isRed(px: Int) =
    Color.alpha(px) == 255 && Color.red(px) == 220 && Color.green(px) == 30 && Color.blue(px) == 40

  private fun isTransparent(px: Int) = Color.alpha(px) == 0

  private fun isWhite(px: Int) =
    Color.alpha(px) > 200 && Color.red(px) > 230 && Color.green(px) > 230 && Color.blue(px) > 230

  @Test
  fun outputIsAlways512Square() {
    val out = render(source(300, 900), spec())
    assertEquals(512, out.width)
    assertEquals(512, out.height)
    assertEquals(Bitmap.Config.ARGB_8888, out.config)
  }

  @Test
  fun squareSourceFillsTheWholeSticker() {
    val out = render(source(400, 400), spec())
    assertTrue(isRed(out.getPixel(256, 256)))
    assertTrue(isRed(out.getPixel(3, 3)))
    assertTrue(isRed(out.getPixel(508, 508)))
  }

  @Test
  fun roundedCornersAreTransparent() {
    val out = render(source(400, 400), spec(radius = 0.25f))
    assertTrue(isTransparent(out.getPixel(1, 1)))
    assertTrue(isTransparent(out.getPixel(510, 510)))
    assertTrue(isRed(out.getPixel(256, 256)))
    assertTrue("edge middle stays filled", isRed(out.getPixel(256, 4)))
  }

  @Test
  fun wideSourceIsLetterboxedNotStretched() {
    val out = render(source(800, 400), spec())
    assertTrue("above the image", isTransparent(out.getPixel(256, 10)))
    assertTrue("below the image", isTransparent(out.getPixel(256, 501)))
    assertTrue(isRed(out.getPixel(256, 256)))
    assertTrue("full width", isRed(out.getPixel(3, 256)))
  }

  @Test
  fun whiteFrameIsDrawnAtTheEdge() {
    val out = render(source(400, 400), spec(border = "white", borderPx = 16))
    assertTrue(isRed(out.getPixel(256, 256)))
    val edge = (0 until 40).map { out.getPixel(it, 256) }
    assertTrue("white frame near the left edge", edge.any(::isWhite))
  }

  @Test
  fun noFrameMeansNoWhitePixels() {
    val out = render(source(400, 400), spec(radius = 0.1f))
    val row = (0 until 512).map { out.getPixel(it, 256) }
    assertTrue(row.none(::isWhite))
  }

  @Test
  fun cutoutIgnoresCornerRadius() {
    val out = render(source(400, 400), spec(radius = 0.3f, cutout = true))
    assertTrue("no corner clip on cut-outs", isRed(out.getPixel(3, 3)))
  }

  @Test
  fun grayscaleLookMakesTheImageGrey() {
    val out = render(source(400, 400), spec().copy(look = listOf(LookOp("grayscale", 1f))))
    val px = out.getPixel(256, 256)
    assertTrue(Math.abs(Color.red(px) - Color.green(px)) <= 2)
    assertTrue(Math.abs(Color.green(px) - Color.blue(px)) <= 2)
  }

  @Test
  fun bannerIsDrawnBehindTheText() {
    val blue = Color.rgb(20, 60, 230)
    val text = MemeTextItem(
      text = "HALLO",
      style = MemeTextStyle(shape = TextShapes.BANNER, shapeColor = blue, outlinePx = 0f),
      box = MemeTextBox(0.5f, 0.5f, 0.5f, 0.15f)
    )
    val out = render(source(400, 400), spec().copy(texts = listOf(text)))
    val px = IntArray(512 * 512)
    out.getPixels(px, 0, 512, 0, 0, 512, 512)
    // The banner is at least as wide as the text box and a text line high.
    assertTrue(px.count { it == blue } > 256 * 30)
    assertTrue(isRed(out.getPixel(256, 60)))
  }

  @Test
  fun scissorCutsTheTextAtThePictureEdge() {
    // Wide picture: it fills the middle band, free sticker area above and below.
    val blue = Color.rgb(20, 60, 230)
    fun banner(clip: Boolean) = MemeTextItem(
      text = "HALLO",
      style = MemeTextStyle(shape = TextShapes.BANNER, shapeColor = blue, outlinePx = 0f),
      box = MemeTextBox(0.5f, 0.05f, 0.6f, 0.3f),
      clip = clip
    )
    fun blueAbove(out: Bitmap) = (0 until 512).sumOf { x -> (0 until 120).count { y -> out.getPixel(x, y) == blue } }
    val whole = render(source(400, 200), spec().copy(texts = listOf(banner(false))))
    val cut = render(source(400, 200), spec().copy(texts = listOf(banner(true))))
    assertTrue("whole text reaches past the picture", blueAbove(whole) > 0)
    assertEquals("cut text stays inside the picture", 0, blueAbove(cut))
  }

  @Test
  fun paintStrokeIsDrawnOverTheImage() {
    val line = PaintStroke(Color.WHITE, 0.05f, floatArrayOf(0.1f, 0.5f, 0.9f, 0.5f))
    val out = render(source(400, 400), spec().copy(strokes = listOf(line)))
    assertTrue(isWhite(out.getPixel(256, 256)))
    assertTrue(isRed(out.getPixel(256, 60)))
  }

  @Test
  fun cutoutOutlineIsSmoothAndRound() {
    // Opaque red disc on a transparent square, outlined in white.
    val src = Bitmap.createBitmap(400, 400, Bitmap.Config.ARGB_8888)
    for (y in 0 until 400) {
      for (x in 0 until 400) {
        if (Math.hypot(x - 200.0, y - 200.0) <= 120.0) src.setPixel(x, y, red)
      }
    }
    val out = render(src, spec(border = "white", borderPx = 12, cutout = true).copy(subjectOutline = true))
    assertTrue("middle stays the subject", isRed(out.getPixel(256, 256)))
    assertTrue("corner stays empty", isTransparent(out.getPixel(4, 4)))
    // Walk outwards from the middle: the outline is white in every direction.
    for (deg in listOf(0, 30, 45, 60, 90, 135, 180, 225, 270, 315)) {
      val a = Math.toRadians(deg.toDouble())
      val hits = (130 until 256).count { d ->
        isWhite(out.getPixel((256 + Math.cos(a) * d).toInt(), (256 + Math.sin(a) * d).toInt()))
      }
      assertTrue("outline at $deg° ($hits px)", hits in 5..20)
    }
  }

  @Test
  fun cutoutBackgroundFillsBehindTheSubjectOnly() {
    // Red disc on a transparent square; a half-transparent blue background behind it.
    val src = Bitmap.createBitmap(400, 400, Bitmap.Config.ARGB_8888)
    for (y in 0 until 400) {
      for (x in 0 until 400) {
        if (Math.hypot(x - 200.0, y - 200.0) <= 120.0) src.setPixel(x, y, red)
      }
    }
    val blue = Color.argb(128, 0, 0, 255)
    val out = render(src, spec(cutout = true).copy(cutoutBackground = blue))
    assertTrue("subject stays on top", isRed(out.getPixel(256, 256)))
    val corner = out.getPixel(6, 6)
    assertTrue("corner is the background", Color.blue(corner) > 200 && Color.alpha(corner) in 120..136)

    val plain = render(src, spec(cutout = true))
    assertTrue("without background the corner stays empty", isTransparent(plain.getPixel(6, 6)))
  }
}
