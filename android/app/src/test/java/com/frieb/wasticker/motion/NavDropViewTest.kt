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

/** Pixels of the bottom nav's marker: the pill moves with the probe and shows the labels only inside itself. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35], qualifiers = "mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class NavDropViewTest {
  private val accent = Color.rgb(255, 97, 23)
  private val context = RuntimeEnvironment.getApplication()
  private val probe = View(context)

  private fun View.place(l: Int, t: Int, w: Int, h: Int) {
    measure(
      View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY),
      View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY)
    )
    layout(l, t, l + w, t + h)
  }

  private fun nav() = NavDropView(context).apply {
    addView(probe)
    // Stands in for the white labels: covers the whole dock.
    addView(View(context).apply { setBackgroundColor(Color.WHITE) }.also { it.place(8, 34, 262, 4) })
    place(0, 0, 278, 78)
    setTabs(floatArrayOf(0f, 131f, 137f, 111f, 248f, 48f))
    setFill(accent)
  }

  private fun View.shot(): Bitmap =
    Bitmap.createBitmap(278, 78, Bitmap.Config.ARGB_8888).also { draw(Canvas(it)) }

  private fun NavDropView.run(to: Float, frames: Int): Bitmap {
    val from = probe.translationX
    var last = shot()
    for (n in 1..frames) {
      probe.translationX = from + (to * NavDropView.PROBE_DP - from) * n / frames
      SystemClock.setCurrentTimeMillis(SystemClock.uptimeMillis() + 16)
      last = shot()
    }
    return last
  }

  @Test
  fun labelsShowOnlyInsideThePill() {
    val shot = nav().shot()
    assertEquals(accent, shot.getPixel(60, 25))
    assertEquals(Color.WHITE, shot.getPixel(60, 36))
    assertEquals(0, Color.alpha(shot.getPixel(210, 25)))
    assertEquals(0, Color.alpha(shot.getPixel(210, 36)))
  }

  @Test
  fun followsTheProbeAsOnePieceAndRestsBehindTheOtherTab() {
    val view = nav()
    val half = view.run(0.5f, 12)
    for (x in 100..180) assertEquals("gap at $x", accent, half.getPixel(x, 42))
    view.run(1f, 12)
    val done = view.run(1f, 120)
    assertEquals(accent, done.getPixel(210, 25))
    assertEquals(0, Color.alpha(done.getPixel(60, 25)))
  }

  @Test
  fun withoutAnimationsThePillJumps() {
    val view = nav().apply { still = true }
    probe.translationX = NavDropView.PROBE_DP
    val shot = view.shot()
    assertEquals(accent, shot.getPixel(210, 25))
    assertNotEquals(accent, shot.getPixel(60, 25))
  }
}
