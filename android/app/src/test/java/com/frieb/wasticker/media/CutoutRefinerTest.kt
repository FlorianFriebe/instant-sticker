package com.frieb.wasticker.media

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.net.Uri
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.io.FileOutputStream

/** Chosen subjects and pen strokes as pixels, with real bitmaps. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class CutoutRefinerTest {
  private val context = RuntimeEnvironment.getApplication()
  private val blue = Color.rgb(20, 60, 200)

  private fun png(name: String, w: Int, h: Int, color: Int): File {
    val file = File(context.cacheDir, name)
    val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).apply { eraseColor(color) }
    FileOutputStream(file).use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
    return file
  }

  private val photo by lazy { Uri.fromFile(png("photo.png", 1200, 600, blue)) }

  private fun half(left: Boolean) = CutoutRefiner.Layer(
    png("half_$left.png", 600, 600, Color.WHITE),
    CutoutGeometry.SubjectBounds(if (left) 0f else 0.5f, 0f, 0.5f, 1f)
  )

  private fun refine(
    layers: List<CutoutRefiner.Layer>,
    strokes: List<CutoutGeometry.BrushStroke> = emptyList(),
    maxSide: Int = 1024
  ): Bitmap {
    val file = CutoutRefiner.refine(context, CutoutRefiner.Request(photo, layers, strokes, 30, maxSide))
    return BitmapFactory.decodeFile(file.absolutePath)
  }

  private fun line(erase: Boolean, vararg points: Float) = CutoutGeometry.BrushStroke(erase, 0.05f, points)

  private fun alpha(b: Bitmap, x: Float, y: Float) = Color.alpha(
    b.getPixel((x * b.width).toInt(), (y * b.height).toInt())
  )

  @Test
  fun keepsOnlyTheChosenSubjectWithThePhotosColours() {
    val out = refine(listOf(half(left = true)))
    assertEquals(1024, out.width)
    assertEquals(512, out.height)
    assertEquals(blue, out.getPixel(200, 200))
    assertEquals(0, alpha(out, 0.75f, 0.5f))
  }

  @Test
  fun strokesBringBackAndTakeAwayInOrder() {
    val strokes = listOf(
      line(false, 0.7f, 0.5f, 0.9f, 0.5f),
      line(true, 0.2f, 0.5f),
      line(true, 0.8f, 0.5f)
    )
    val out = refine(listOf(half(left = true)), strokes)
    assertEquals(blue, out.getPixel((0.72f * out.width).toInt(), out.height / 2))
    assertEquals(0, alpha(out, 0.2f, 0.5f))
    assertEquals("erased after painting", 0, alpha(out, 0.8f, 0.5f))
    assertEquals(255, alpha(out, 0.4f, 0.2f))
  }

  @Test
  fun aRingCountsWithItsWholeInside() {
    val ring = CutoutGeometry.BrushStroke(
      false,
      0.01f,
      floatArrayOf(0.6f, 0.2f, 0.9f, 0.2f, 0.9f, 0.8f, 0.6f, 0.8f),
      CutoutGeometry.MODE_AREA
    )
    val out = refine(emptyList(), listOf(ring))
    assertEquals(255, alpha(out, 0.75f, 0.5f))
    assertEquals(0, alpha(out, 0.3f, 0.5f))
  }

  @Test
  fun nothingChosenIsClearAndFullSizeKeepsEveryPixel() {
    val out = refine(emptyList(), maxSide = CutoutSource.FULL_SIDE)
    assertEquals(1200, out.width)
    assertEquals(0, alpha(out, 0.5f, 0.5f))
  }

  @Test
  fun olderResultsStayUntilSeveralNewerOnesExist() {
    val files =
      List(8) { CutoutRefiner.refine(context, CutoutRefiner.Request(photo, listOf(half(true)), emptyList(), 0, 512)) }
    assertTrue("the last ones may still be on screen", files.takeLast(3).all { it.exists() })
    assertFalse(files.all { it.exists() })
  }

  @Test
  fun tallScreenshotsKeepTheirSharpness() {
    val tall = Uri.fromFile(png("tall.png", 1080, 2400, blue))
    val bmp = MediaFrames.decodeOrientedBitmap(context, tall)!!
    assertEquals(2048, bmp.height)
    assertEquals(921, bmp.width)
    assertEquals(1, MediaFrames.sampleSizeFor(4000, 3000, 2048))
    assertEquals(2, MediaFrames.sampleSizeFor(4096, 3072, 2048))
    assertEquals(4, MediaFrames.sampleSizeFor(9000, 1000, 2048))
    // Asked for in full: a 108 megapixel photo would take 430 MB.
    assertEquals(4, MediaFrames.sampleSizeFor(12000, 9000, Int.MAX_VALUE))
  }
}
