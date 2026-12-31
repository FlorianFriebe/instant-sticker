/** Pinches the real gallery with two fingers and watches the filter row and the upper edge in every frame. */
package com.frieb.wasticker.gallery

import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.SystemClock
import android.provider.MediaStore
import android.view.InputDevice
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.runner.lifecycle.ActivityLifecycleMonitorRegistry
import androidx.test.runner.lifecycle.Stage
import com.facebook.react.uimanager.util.ReactFindViewUtil
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

class GalleryZoomDeviceTest {
  private val instrumentation = InstrumentationRegistry.getInstrumentation()
  private val context get() = instrumentation.targetContext
  private val pictures = ArrayList<Uri>()
  private lateinit var grid: GalleryGridView
  private lateinit var list: RecyclerView
  private lateinit var row: View

  /** One drawn frame: how far the row is pushed up, and where the first picture starts on the screen (px). */
  private data class Frame(
    val shift: Float,
    val firstTop: Float,
    val columns: Int,
  )

  @Before
  fun openGallery() {
    val resolver = context.contentResolver
    val picture = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.MAGENTA) }
    repeat(200) { number ->
      val values =
        ContentValues().apply {
          put(MediaStore.Images.Media.DISPLAY_NAME, "zoom_$number.png")
          put(MediaStore.Images.Media.MIME_TYPE, "image/png")
          put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Zoom")
        }
      val uri = checkNotNull(resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values))
      pictures += uri
      checkNotNull(resolver.openOutputStream(uri)).use { picture.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }
    val launch = checkNotNull(context.packageManager.getLaunchIntentForPackage(context.packageName))
    context.startActivity(launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK))
    waitUntilNothingIsMissing {
      val root = resumedActivity()?.window?.decorView ?: return@waitUntilNothingIsMissing "the open app"
      grid = find(root) { it is GalleryGridView } as? GalleryGridView ?: return@waitUntilNothingIsMissing "the gallery"
      list = find(grid) { it is RecyclerView } as RecyclerView
      row = ReactFindViewUtil.findView(root, "gallery-head") ?: return@waitUntilNothingIsMissing "the filter row"
      val count = list.adapter?.itemCount ?: 0
      when {
        row.height == 0 -> "the height of the filter row"
        count < 100 || list.childCount == 0 -> "enough pictures ($count)"
        !root.hasWindowFocus() -> "the focus, another window lies on the app"
        else -> null
      }
    }
    SystemClock.sleep(2000)
  }

  @After
  fun removePictures() {
    pictures.forEach { runCatching { context.contentResolver.delete(it, null, null) } }
    resumedActivityOnMain()?.let { activity -> instrumentation.runOnMainSync { activity.finish() } }
  }

  @Test
  fun theFilterRowStaysWhereItIsWhileZoomingAtTheTop() {
    for ((from, to) in listOf(WIDE to SMALL, SMALL to WIDE)) {
      val before = columns()
      val frames = pinch(from, to)
      assertNotEquals("the pinch changed nothing", before, columns())
      assertEquals("the row moved", 0f, frames.maxOf { it.shift }, 0.5f)
      // Never more than the usual gap (and a rounding) between the row and the first pictures.
      assertTrue("empty strip below the row", frames.maxOf { it.firstTop } <= row.height + dp(16f))
    }
  }

  @Test
  fun theFilterRowStaysAwayWhileZoomingFurtherDown() {
    instrumentation.runOnMainSync { list.scrollBy(0, 3000) }
    SystemClock.sleep(500)
    for ((from, to) in listOf(WIDE to SMALL, SMALL to WIDE)) {
      val before = columns()
      val frames = pinch(from, to)
      assertNotEquals("the pinch changed nothing", before, columns())
      assertEquals("the row showed up", row.height.toFloat(), frames.minOf { it.shift }, 0.5f)
      assertTrue("empty strip under the header", frames.maxOf { it.firstTop } <= dp(48f))
    }
  }

  /** Two fingers above each other, from [from] to [to] px away from the middle; every frame drawn meanwhile. */
  private fun pinch(
    from: Float,
    to: Float,
  ): List<Frame> {
    val frames = ArrayList<Frame>()
    val watch =
      ViewTreeObserver.OnPreDrawListener {
        val first = (0 until list.childCount).minOf { list.getChildAt(it).top }
        val top = list.pivotY + (first - list.pivotY) * list.scaleY + list.translationY
        frames += Frame(-row.translationY, top, columns())
        true
      }
    val place = IntArray(2)
    instrumentation.runOnMainSync {
      grid.getLocationOnScreen(place)
      grid.viewTreeObserver.addOnPreDrawListener(watch)
    }
    val x = place[0] + grid.width / 2f
    val y = place[1] + grid.height / 2f
    val start = SystemClock.uptimeMillis()
    touch(start, MotionEvent.ACTION_DOWN, x, y - from)
    val second = 1 shl MotionEvent.ACTION_POINTER_INDEX_SHIFT
    touch(start, MotionEvent.ACTION_POINTER_DOWN or second, x, y - from, y + from)
    for (step in 1..STEPS) {
      SystemClock.sleep(16)
      val away = from + (to - from) * step / STEPS
      touch(start, MotionEvent.ACTION_MOVE, x, y - away, y + away)
    }
    touch(start, MotionEvent.ACTION_POINTER_UP or second, x, y - to, y + to)
    touch(start, MotionEvent.ACTION_UP, x, y - to)
    SystemClock.sleep(800)
    instrumentation.runOnMainSync { grid.viewTreeObserver.removeOnPreDrawListener(watch) }
    println("Zoom frames: ${frames.distinct()}")
    assertTrue("nothing was drawn", frames.size > 5)
    return frames
  }

  private fun touch(
    start: Long,
    action: Int,
    x: Float,
    vararg ys: Float,
  ) {
    val pointers =
      Array(ys.size) { index ->
        MotionEvent.PointerProperties().apply {
          id = index
          toolType = MotionEvent.TOOL_TYPE_FINGER
        }
      }
    val coords =
      Array(ys.size) { index ->
        MotionEvent.PointerCoords().apply {
          this.x = x
          y = ys[index]
          pressure = 1f
          size = 1f
        }
      }
    val now = SystemClock.uptimeMillis()
    val event =
      MotionEvent.obtain(
        start,
        now,
        action,
        ys.size,
        pointers,
        coords,
        0,
        0,
        1f,
        1f,
        0,
        0,
        InputDevice.SOURCE_TOUCHSCREEN,
        0,
      )
    assertTrue("touch refused", instrumentation.uiAutomation.injectInputEvent(event, true))
    event.recycle()
  }

  private fun columns() = (list.layoutManager as GridLayoutManager).spanCount

  private fun dp(value: Float) = value * context.resources.displayMetrics.density

  private fun find(
    view: View,
    match: (View) -> Boolean,
  ): View? {
    if (match(view)) return view
    if (view !is ViewGroup) return null
    return (0 until view.childCount).firstNotNullOfOrNull { find(view.getChildAt(it), match) }
  }

  private fun resumedActivity(): Activity? =
    ActivityLifecycleMonitorRegistry.getInstance().getActivitiesInStage(Stage.RESUMED).firstOrNull()

  private fun resumedActivityOnMain(): Activity? {
    var found: Activity? = null
    instrumentation.runOnMainSync { found = resumedActivity() }
    return found
  }

  /** [missing] names what is not there yet, or null. */
  private fun waitUntilNothingIsMissing(missing: () -> String?) {
    val end = SystemClock.uptimeMillis() + 60_000
    var left: String? = null
    while (SystemClock.uptimeMillis() < end) {
      instrumentation.runOnMainSync { left = missing() }
      if (left == null) return
      SystemClock.sleep(250)
    }
    throw AssertionError("Missing: $left")
  }

  private companion object {
    /** Finger distances from the middle (px): twice as wide apart is about three column steps. */
    const val SMALL = 260f
    const val WIDE = 520f
    const val STEPS = 40
  }
}
