package com.frieb.wasticker.motion

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.os.SystemClock
import android.view.View
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Pixels of the native "Freistellen" drawing: live strokes, glow and dots. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35], qualifiers = "mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class CutoutStageViewTest {
  private val photo = Color.rgb(30, 120, 220)
  private val accent = Color.rgb(255, 97, 23)
  private val removal = Color.rgb(229, 50, 45)

  private fun stage() = CutoutStageView(RuntimeEnvironment.getApplication()).apply {
    measure(
      View.MeasureSpec.makeMeasureSpec(200, View.MeasureSpec.EXACTLY),
      View.MeasureSpec.makeMeasureSpec(200, View.MeasureSpec.EXACTLY)
    )
    layout(0, 0, 200, 200)
    setArea(20f, 20f, 160f, 160f)
    setColors(accent, Color.argb(128, 0, 0, 0), removal)
    usePicture(Bitmap.createBitmap(80, 80, Bitmap.Config.ARGB_8888).apply { eraseColor(photo) })
  }

  private fun View.shot(): Bitmap =
    Bitmap.createBitmap(200, 200, Bitmap.Config.ARGB_8888).also { draw(Canvas(it)) }

  @Test
  fun keepingBringsThePhotoBackAndErasingDimsIt() {
    val view = stage()
    view.setStrokes(
      listOf(
        StageStroke(false, 0.05f, floatArrayOf(0.2f, 0.25f, 0.8f, 0.25f), ring = false),
        StageStroke(true, 0.05f, floatArrayOf(0.2f, 0.75f, 0.8f, 0.75f), ring = false)
      )
    )
    val shot = view.shot()
    assertEquals(photo, shot.getPixel(100, 60))
    assertEquals(Color.blue(photo) / 2f, Color.blue(shot.getPixel(100, 140)).toFloat(), 3f)
    assertEquals(0, Color.alpha(shot.getPixel(100, 100)))
  }

  @Test
  fun theStrokeUnderTheFingerShowsItsColourAndFadesAfterwards() {
    val view = stage()
    val points = floatArrayOf(0.2f, 0.25f, 0.8f, 0.25f)
    view.setStrokes(listOf(StageStroke(false, 0.1f, points, ring = false, live = true)))
    val held = view.shot()
    assertNotEquals(photo, held.getPixel(100, 60))
    assertEquals("clear edge in the full colour", accent, held.getPixel(100, 45))
    view.setStrokes(listOf(StageStroke(false, 0.1f, points, ring = false)))
    repeat(8) {
      view.shot()
      SystemClock.setCurrentTimeMillis(SystemClock.uptimeMillis() + 50)
    }
    assertEquals(photo, view.shot().getPixel(100, 60))
  }

  @Test
  fun aRingAroundASubjectStaysColouredUntilItsResultIsThere() {
    val view = stage()
    val ring = floatArrayOf(0.2f, 0.2f, 0.8f, 0.2f, 0.8f, 0.8f, 0.2f, 0.8f)
    view.setStrokes(listOf(StageStroke(true, 0.01f, ring, ring = true, guess = true)))
    val shot = view.shot().getPixel(100, 100)
    assertEquals(0.42f * 255, Color.alpha(shot).toFloat(), 4f)
    assertEquals(Color.red(removal).toFloat(), Color.red(shot).toFloat(), 4f)
  }

  @Test
  fun dotsCoverThePhotoFirstAndAreGoneAtTheEnd() {
    val view = stage()
    view.startDots(1, 0.5f, 0.5f)
    assertEquals(photo, view.shot().getPixel(100, 100))
    SystemClock.setCurrentTimeMillis(SystemClock.uptimeMillis() + CutoutDots.DURATION_MS / 2)
    val half = view.shot()
    assertEquals("the middle goes first", 0, Color.alpha(half.getPixel(100, 100)))
    assertNotEquals("the corner is still there", 0, Color.alpha(half.getPixel(23, 23)))
    SystemClock.setCurrentTimeMillis(SystemClock.uptimeMillis() + CutoutDots.DURATION_MS)
    assertEquals(0, Color.alpha(view.shot().getPixel(23, 23)))
  }

  @Test
  fun withoutAnimationsThereAreNoDotsAndTheGlowStandsStill() {
    val view = stage()
    view.still = true
    view.startDots(1, 0.5f, 0.5f)
    assertEquals(0, Color.alpha(view.shot().getPixel(100, 100)))
    view.setGlow(listOf(floatArrayOf(0.25f, 0.25f, 0.75f, 0.25f, 0.75f, 0.75f, 0.25f, 0.75f)))
    val shot = view.shot()
    assertNotEquals(0, Color.alpha(shot.getPixel(100, 100)))
    assertEquals(0, Color.alpha(shot.getPixel(30, 30)))
    view.setGlow(emptyList())
    assertEquals(0, Color.alpha(view.shot().getPixel(100, 100)))
  }
}
