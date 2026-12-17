package com.frieb.wasticker.render

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.net.Uri
import com.facebook.react.bridge.JavaOnlyMap
import com.frieb.wasticker.bridge.StickerCalls
import com.frieb.wasticker.bridge.withStyleOptions
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import kotlin.math.abs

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
  fun independentlyRoundedCornersClipOnlyTheirOwnPixels() {
    val input = source(128, 128)
    val output = render(input, spec().copy(cornerRadii = listOf(0.25f, 0f, 0.1f, 0f)))
    assertTrue(isTransparent(output.getPixel(0, 0)))
    assertTrue(isRed(output.getPixel(511, 0)))
    assertTrue(isTransparent(output.getPixel(511, 511)))
    assertTrue(isRed(output.getPixel(0, 511)))
    assertTrue(isRed(output.getPixel(256, 256)))
    input.recycle()
    output.recycle()
  }

  @Test
  fun cornerFillRepairsOnlyTheSelectedRoundedCorner() {
    val input = source(128, 128)
    android.graphics.Canvas(input).apply {
      val paint = android.graphics.Paint().apply { color = Color.BLACK }
      for (y in 0 until 16) {
        for (x in 0 until 16) {
          if ((16 - x) * (16 - x) + (16 - y) * (16 - y) > 256) {
            drawRect(x.toFloat(), y.toFloat(), x + 1f, y + 1f, paint)
            drawRect(127f - x, y.toFloat(), 128f - x, y + 1f, paint)
          }
        }
      }
    }
    val output = render(input, spec().copy(cornerFill = CornerFill.Options("blur", 12f, Color.WHITE, corners = 1)))
    assertTrue(isRed(output.getPixel(0, 0)))
    assertEquals(Color.BLACK, output.getPixel(511, 0))
    assertTrue(isRed(output.getPixel(256, 256)))
    val colored = render(input, spec().copy(cornerFill = CornerFill.Options("color", 0f, Color.BLUE, corners = 3)))
    assertEquals(Color.BLUE, colored.getPixel(0, 0))
    assertEquals(Color.BLUE, colored.getPixel(511, 0))
    colored.recycle()
    input.recycle()
    output.recycle()
  }

  @Test
  fun dashedBorderHasTransparentGapsAndIsStable() {
    val image = source(128, 128)
    val settings = spec(border = "white", borderPx = 10).copy(borderKind = "dash", borderGapPx = 8f)
    val out = render(image, settings)
    val again = render(image, settings)
    assertTrue((20 until 490).any { isWhite(out.getPixel(it, 8)) })
    assertTrue((20 until 490).any { isTransparent(out.getPixel(it, 8)) })
    assertTrue(isTransparent(out.getPixel(256, 16)))
    assertEquals(out.getPixel(100, 8), again.getPixel(100, 8))
    listOf(image, out, again).forEach { it.recycle() }
  }

  @Test
  fun warmthAndVignetteAffectOnlyPicturePixels() {
    val input = source(128, 128).apply {
      eraseColor(Color.rgb(128, 128, 128))
      setPixels(IntArray(8 * 8), 0, 8, 0, 0, 8, 8)
    }
    val output = render(input, spec().copy(look = listOf(LookOp("warmth", 1f), LookOp("vignette", 1f))))
    val center = output.getPixel(256, 256)
    val edge = output.getPixel(6, 256)
    assertTrue(Color.red(center) > Color.blue(center))
    assertEquals(128, Color.green(center))
    assertTrue(Color.red(edge) < Color.red(center))
    assertEquals(255, Color.alpha(edge))
    assertTrue(isTransparent(output.getPixel(17, 17)))
    input.recycle()
    output.recycle()
  }

  @Test
  fun videoCutoutReadsAccuracyAndAreaWithCompatibleDefaults() {
    val context = RuntimeEnvironment.getApplication()
    val crop = spec().copy(cropX = 0.1f, cropWidth = 0.8f)
    val restored = crop.withStyleOptions(context, JavaOnlyMap.of("cutout", true))
    val chosen = crop.withStyleOptions(
      context,
      JavaOnlyMap.of("cutout", true, "cutoutAccuracy", "fast", "cutoutArea", "full")
    )
    assertFalse(restored.cutoutFast)
    assertArrayEquals(floatArrayOf(0.1f, 0f, 0.8f, 1f), restored.cutoutCrop(), 0f)
    assertTrue(chosen.cutoutFast)
    assertNull(chosen.cutoutCrop())
  }

  @Test
  fun roundedCropMatchesDecodedWebpAndPreview() {
    val context = RuntimeEnvironment.getApplication()
    val file = File(context.cacheDir, "crop.png")
    val bitmap = source(200, 100)
    bitmap.setPixels(IntArray(10000) { Color.BLUE }, 0, 100, 0, 0, 100, 100)
    file.outputStream().use { assertTrue(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)) }
    bitmap.recycle()
    val uri = Uri.fromFile(file)
    val crop = spec(radius = 0.25f).copy(cropX = 0.25f, cropWidth = 0.75f)
    val preview = WebpStickerEngine.renderPreviewResult(context, uri, "static", crop, 0, 0)
    val png = BitmapFactory.decodeFile(preview.frameFiles.single().path)
    val result = WebpStickerEngine.createStaticSticker(context, uri, crop)
    val webp = BitmapFactory.decodeByteArray(result.bytes, 0, result.bytes.size)
    assertEquals(512, webp.width)
    assertEquals(512, webp.height)
    assertTrue(isTransparent(png.getPixel(20, 90)))
    assertEquals(Color.BLUE, png.getPixel(80, 256))
    assertTrue(isRed(png.getPixel(300, 256)))
    for (y in 8 until 512 step 16) {
      for (x in 8 until 512 step 16) {
        val expected = png.getPixel(x, y)
        val actual = webp.getPixel(x, y)
        assertTrue("alpha at $x,$y", abs(Color.alpha(expected) - Color.alpha(actual)) <= 4)
        // Skip chroma bleed at the colour boundary and translucent edges.
        if (Color.alpha(expected) == 255 && abs(x - 171) > 8) {
          for (shift in listOf(0, 8, 16)) {
            assertTrue("colour at $x,$y", abs((expected shr shift and 255) - (actual shr shift and 255)) <= 20)
          }
        }
      }
    }
    listOf(png, webp, result.previewBitmap).forEach { it.recycle() }
  }

  @Test
  fun gifPreviewKeepsIndividualDurationsAfterHoldingAndReversing() {
    val context = RuntimeEnvironment.getApplication()
    val file = File(context.cacheDir, "timed.gif")
    val frames = listOf(red, Color.BLUE, Color.GREEN).map { color -> IntArray(1024) { color } }
    file.writeBytes(GifEncoder.encode(32, 32, frames, listOf(100, 200, 300)))
    val preview = WebpStickerEngine.renderPreviewResult(
      context,
      Uri.fromFile(file),
      "gif",
      spec(),
      0,
      600,
      speedMultiplier = 2f,
      playback = "bounce",
      reverse = true,
      edits = FrameEdits(holds = setOf(100)),
    )
    assertEquals(4, preview.frameFiles.size)
    assertEquals(listOf(150, 200, 50, 200), preview.frameDurationsMs)
  }

  @Test
  fun cancelledGifLeavesNoPackFilesAndCanBeExportedAgain() {
    val context = RuntimeEnvironment.getApplication()
    val file = File(context.cacheDir, "two.gif")
    val frames = listOf(red, Color.BLUE).map { color -> IntArray(1024) { color } }
    file.writeBytes(GifEncoder.encode(32, 32, frames, listOf(100, 100)))
    val options = JavaOnlyMap().apply {
      putString("kind", "gif")
      putString("uri", Uri.fromFile(file).toString())
      putDouble("cropX", 0.0)
      putDouble("cropY", 0.0)
      putDouble("cropWidth", 1.0)
      putDouble("cropHeight", 1.0)
      putDouble("cornerRadiusRatio", 0.0)
      putString("borderStyle", "none")
      putInt("borderWidthPx", 0)
      putNull("emojis")
    }
    fun files() = context.filesDir.walk().filter { it.isFile }.associate { it.path to it.length() }
    val before = files()
    for (stage in listOf("read", "crop", "encode")) {
      val cancel = ExportCancel()
      val progress = cancel.guard { _, phase, done, _ ->
        if (phase == stage && done == 1) cancel.request()
      }
      assertThrows(ExportCancelledException::class.java) {
        StickerCalls.createAndAddSticker(context, options, progress, cancel)
      }
      assertTrue(cancel.isRequested)
      assertEquals(before, files())
    }
    val retry = StickerCalls.encodeSticker(context, options) { _, _, _, _ -> }
    assertTrue(WebpAnimMuxer.isAnimatedWebp(retry.bytes))
    assertEquals(2, retry.frameCount)
    retry.previewBitmap.recycle()
  }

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
  fun mirrorsTextPixelsAroundTheLayerCenter() {
    val layer = MemeTextItem(
      text = "F",
      style = MemeTextStyle(color = Color.BLUE, outlinePx = 0f),
      box = MemeTextBox(0.5f, 0.5f, 0.45f, 0.45f)
    )
    val normal = render(source(256, 256), spec().copy(texts = listOf(layer)))
    val mirrored = render(source(256, 256), spec().copy(texts = listOf(layer.copy(flipX = true))))
    fun inkCenter(bitmap: Bitmap): Double {
      val columns = (0 until 512).map { x -> (0 until 512).count { y -> bitmap.getPixel(x, y) == Color.BLUE } }
      assertTrue(columns.sum() > 0)
      return columns.withIndex().sumOf { (x, count) -> x * count }.toDouble() / columns.sum()
    }
    val originalCenter = inkCenter(normal)
    val mirroredCenter = inkCenter(mirrored)
    assertTrue(abs(originalCenter - mirroredCenter) > 5)
    // Text hinting can move coverage by a few pixels under a negative transform.
    assertEquals(511.0, originalCenter + mirroredCenter, 8.0)
  }

  @Test
  fun mirrorsImageLayersAroundTheirCenter() {
    val marker = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888)
    for (x in 0 until 32) for (y in 0 until 32) marker.setPixel(x, y, Color.BLUE)
    val layer = MemeTextItem(
      text = "",
      style = MemeTextStyle(),
      box = MemeTextBox(0.5f, 0.5f, 0.5f, 0.5f),
      image = marker
    )
    val normal = render(source(256, 256), spec().copy(texts = listOf(layer)))
    val mirrored = render(source(256, 256), spec().copy(texts = listOf(layer.copy(flipX = true, flipY = true))))
    assertEquals(Color.BLUE, normal.getPixel(180, 180))
    assertEquals(red, mirrored.getPixel(180, 180))
    assertEquals(Color.BLUE, mirrored.getPixel(330, 330))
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
