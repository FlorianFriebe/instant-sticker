package com.frieb.wasticker.motion

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** The outline follows strokes that the cut-out picture does not have yet. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class CutoutOutlineViewTest {
  /** 200 px picture whose left half (0..100) is the subject; ring of 10 px. */
  private val cut = Bitmap.createBitmap(200, 200, Bitmap.Config.ARGB_8888).also {
    Canvas(it).drawRect(0f, 0f, 100f, 200f, Paint().apply { color = Color.RED })
  }

  private fun ring(vararg strokes: StageStroke) = CutoutOutlineView.ringOf(cut, 0.05f, strokes.toList())

  private fun alpha(bitmap: Bitmap?, x: Int, y: Int): Int {
    val pad = (bitmap!!.width - 200) / 2
    return Color.alpha(bitmap.getPixel(pad + x, pad + y))
  }

  @Test
  fun withoutStrokesItSurroundsTheSubject() {
    val ring = ring()
    assertEquals(255, alpha(ring.bitmap, 105, 100))
    assertEquals(0, alpha(ring.bitmap, 125, 100))
    assertNull(ring.inside)
  }

  @Test
  fun keepingMovesItOutwards() {
    val ring = ring(StageStroke(false, 0.1f, floatArrayOf(0.5f, 0.5f, 0.7f, 0.5f), ring = false))
    assertEquals(255, alpha(ring.bitmap, 165, 100))
    assertEquals(0, alpha(ring.bitmap, 175, 100))
  }

  @Test
  fun erasingShowsTheNewEdgeInsideTheStroke() {
    // Erased: a line of 80 px from top to bottom, x 40..120.
    val ring = ring(StageStroke(true, 0.2f, floatArrayOf(0.4f, 0f, 0.4f, 1f), ring = false))
    assertEquals("new edge beside what is left", 255, alpha(ring.inside, 45, 100))
    assertEquals("the rest of the erased part is free", 0, alpha(ring.inside, 60, 100))
    assertEquals("the old edge is gone", 0, alpha(ring.inside, 105, 100))
    assertEquals("nothing over the subject", 0, alpha(ring.inside, 30, 100))
  }
}
