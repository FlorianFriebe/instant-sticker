package com.frieb.wasticker.media

import android.app.ActivityManager
import android.graphics.Bitmap
import android.os.Process
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** The subject recognition really runs in its own process, and the app survives a native crash in there. */
class SubjectHelperDeviceTest {
  private val context get() = InstrumentationRegistry.getInstrumentation().targetContext

  private fun helperPid(): Int? = context.getSystemService(ActivityManager::class.java)
    .runningAppProcesses.firstOrNull { it.processName == "${context.packageName}:motiv" }?.pid

  /** Without Google Play services the answer is null; what counts is that there is one. */
  private fun search() {
    val picture = Bitmap.createBitmap(640, 480, Bitmap.Config.ARGB_8888)
    try {
      SubjectFinder.shared.find(context, picture, each = true, timeoutS = 5)
    } finally {
      picture.recycle()
    }
  }

  @Test
  fun aNativeCrashInTheHelperLeavesTheAppRunning() {
    search()
    val first = checkNotNull(helperPid()) { "no helper process" }
    assertNotEquals(Process.myPid(), first)
    repeat(2) {
      val pid = checkNotNull(helperPid())
      Process.sendSignal(pid, SIGSEGV)
      val end = System.currentTimeMillis() + 10_000
      while (helperPid() == pid && System.currentTimeMillis() < end) Thread.sleep(50)
      search()
      val next = checkNotNull(helperPid()) { "helper did not come back" }
      assertTrue("same helper after the crash", next != pid)
    }
  }

  private companion object {
    const val SIGSEGV = 11
  }
}
