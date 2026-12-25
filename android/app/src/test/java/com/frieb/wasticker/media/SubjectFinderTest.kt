package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.os.Binder
import android.os.DeadObjectException
import android.os.IBinder
import android.os.Parcel
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35], application = android.app.Application::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SubjectFinderTest {
  private val asked = ArrayList<Boolean>()
  private var starts = 0

  /** A helper that answers with [answer], or dies when that throws. */
  private inner class Link(val answer: (SubjectWire.Request) -> SubjectsFound?) : HelperLink {
    private var helper: IBinder? = null

    override fun connect(context: Context): IBinder = helper ?: object : Binder() {
      override fun onTransact(code: Int, data: Parcel, reply: Parcel?, flags: Int): Boolean {
        val request = SubjectWire.readRequest(data)
        asked.add(request.each)
        SubjectWire.writeReply(reply!!, answer(request))
        return true
      }
    }.also {
      helper = it
      starts++
    }

    override fun disconnect() {
      helper = null
    }

    override fun release() = Unit
  }

  private val context get() = RuntimeEnvironment.getApplication()
  private val picture = Bitmap.createBitmap(6, 4, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.RED) }

  private fun mask(w: Int, h: Int, color: Int) =
    Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).apply { eraseColor(color) }

  @Test
  fun picturesTravelBothWays() {
    var seen = 0
    val finder = SubjectFinder(
      Link {
        seen = it.picture.getPixel(5, 3)
        SubjectsFound(mask(6, 4, Color.BLUE), listOf(SubjectParts.Part(2, 1, mask(3, 2, Color.GREEN))))
      }
    )
    val found = finder.find(context, picture, each = true, timeoutS = 5)!!
    assertEquals(Color.RED, seen)
    assertEquals(Color.BLUE, found.foreground!!.getPixel(0, 0))
    val part = found.subjects.single()
    assertEquals(listOf(2, 1, 3, 2), listOf(part.left, part.top, part.mask.width, part.mask.height))
    assertEquals(Color.GREEN, part.mask.getPixel(2, 1))
  }

  @Test
  fun aCrashStartsTheHelperAgainWithTheSimplerJob() {
    val finder = SubjectFinder(
      Link { if (it.each) throw DeadObjectException() else SubjectsFound(mask(6, 4, Color.BLUE), emptyList()) }
    )
    assertEquals(Color.BLUE, finder.find(context, picture, each = true, timeoutS = 5)!!.foreground!!.getPixel(0, 0))
    assertEquals(listOf(true, false), asked)
    assertEquals(2, starts)
    // Known by now: no second crash for the next picture.
    finder.find(context, picture, each = true, timeoutS = 5)
    assertEquals(listOf(true, false, false), asked)
  }

  @Test
  fun crashingEveryTimeIsAnErrorAndNotTheEnd() {
    val finder = SubjectFinder(Link { throw DeadObjectException() })
    assertThrows(SubjectFinder.HelperCrash::class.java) { finder.find(context, picture, each = false, timeoutS = 5) }
    assertEquals(2, starts)
  }

  @Test
  fun notAvailableIsPassedOnAndTheNextSearchGetsAFreshHelper() {
    val finder = SubjectFinder(Link { null })
    assertNull(finder.find(context, picture, each = true, timeoutS = 5))
    assertEquals(1, starts)
    assertNull(finder.find(context, picture, each = true, timeoutS = 5))
    assertEquals(2, starts)
    // An error is no crash: single subjects are still asked for.
    assertEquals(listOf(true, true), asked)
  }
}
