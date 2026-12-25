package com.frieb.wasticker.media

import android.app.ActivityManager
import android.graphics.Bitmap
import android.os.Process
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Test

/** The subject recognition really runs in its own process, and the app survives a native crash in there. */
class SubjectHelperDeviceTest {
  private val context get() = InstrumentationRegistry.getInstrumentation().targetContext

  private fun helperPid(): Int? = context.getSystemService(ActivityManager::class.java)
    .runningAppProcesses.firstOrNull { it.processName == "${context.packageName}:motiv" }?.pid

  @Test
  fun aNativeCrashInTheHelperLeavesTheAppRunning() {
    var helper = checkNotNull(ServiceLink.connect(context)) { "no helper process" }
    var pid = checkNotNull(helperPid()) { "helper is not in the list" }
    assertNotEquals(Process.myPid(), pid)
    repeat(2) {
      Process.sendSignal(pid, SIGSEGV)
      // It still answers while Android writes down the crash, and neither the list of running
      // processes nor /proc shows it any more by then. Only its own answer says when it is gone.
      val end = System.currentTimeMillis() + 20_000
      while (helper.pingBinder() && System.currentTimeMillis() < end) Thread.sleep(50)
      assertFalse("the crashed helper still answers", helper.pingBinder())
      helper = checkNotNull(ServiceLink.connect(context)) { "helper did not come back" }
      val next = checkNotNull(helperPid()) { "new helper is not in the list" }
      assertNotEquals("same helper after the crash", pid, next)
      pid = next
    }
    ServiceLink.disconnect()
  }

  /** Without Google Play services the answer is null; what counts is that there is one, twice. */
  @Test
  fun aSearchAlwaysGetsAnAnswer() {
    val picture = Bitmap.createBitmap(640, 480, Bitmap.Config.ARGB_8888)
    repeat(2) { SubjectFinder.shared.find(context, picture, each = true, timeoutS = 5) }
    picture.recycle()
  }

  private companion object {
    const val SIGSEGV = 11
  }
}
