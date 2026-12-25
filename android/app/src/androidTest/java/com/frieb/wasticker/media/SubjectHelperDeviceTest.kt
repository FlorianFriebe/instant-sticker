package com.frieb.wasticker.media

import android.app.ActivityManager
import android.graphics.Bitmap
import android.os.Process
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNotNull
import org.junit.Test
import java.io.File

/** The subject recognition really runs in its own process, and the app survives a native crash in there. */
class SubjectHelperDeviceTest {
  private val context get() = InstrumentationRegistry.getInstrumentation().targetContext

  private fun helperPid(): Int? = context.getSystemService(ActivityManager::class.java)
    .runningAppProcesses.firstOrNull { it.processName == "${context.packageName}:motiv" }?.pid

  private fun startHelper(): Int {
    assertNotNull("no helper process", ServiceLink.connect(context))
    return checkNotNull(helperPid()) { "helper is not in the list" }
  }

  @Test
  fun aNativeCrashInTheHelperLeavesTheAppRunning() {
    var pid = startHelper()
    assertNotEquals(Process.myPid(), pid)
    repeat(2) {
      Process.sendSignal(pid, SIGSEGV)
      // Not the list of running processes: Android drops a crashing one from it while it still answers.
      val end = System.currentTimeMillis() + 20_000
      while (File("/proc/$pid").exists() && System.currentTimeMillis() < end) Thread.sleep(50)
      assertFalse("the crashed helper is still there", File("/proc/$pid").exists())
      val next = startHelper()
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
