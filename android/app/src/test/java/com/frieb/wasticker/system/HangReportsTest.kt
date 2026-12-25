package com.frieb.wasticker.system

import android.app.ApplicationExitInfo
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class HangReportsTest {
  @Test
  fun shortStallsAreNotNoted() {
    assertNull(HangReports.kindFor(1_999))
    assertEquals("Langsam (Haupt-Thread)", HangReports.kindFor(2_000))
    assertEquals("Hänger (Haupt-Thread)", HangReports.kindFor(5_000))
  }

  @Test
  fun trackerReportsWorstLagOnceTheThreadIsBack() {
    val t = HangReports.StallTracker()
    var stacks = 0
    val stack = {
      stacks++
      "stack$stacks"
    }
    assertNull(t.sample(100, stack))
    assertNull(t.sample(2_500, stack))
    assertNull(t.sample(6_000, stack))
    assertNull(t.sample(7_000, stack))
    assertEquals(HangReports.StallTracker.Stall(7_000, "stack2"), t.sample(0, stack))
    assertEquals(2, stacks)
    assertNull(t.sample(0, stack))
  }

  @Test
  fun trackerStopsAfterMaxPerRun() {
    val t = HangReports.StallTracker()
    repeat(HangReports.MAX_PER_RUN) {
      t.sample(3_000) { null }
      assertEquals(3_000L, t.sample(0) { null }?.lagMs)
    }
    t.sample(3_000) { null }
    assertNull(t.sample(0) { null })
  }

  @Test
  fun resetDropsAStallInProgress() {
    val t = HangReports.StallTracker()
    t.sample(9_000) { "x" }
    t.reset()
    assertNull(t.sample(0) { null })
  }

  @Test
  fun mainThreadSectionStopsAtBlankLine() {
    val trace =
      "----- pid 1 -----\n\n\"main\" prio=5 tid=1 Blocked\n  at a.b(C.kt:1)\n  at d.e(F.kt:2)" +
        "\n\n\"other\" tid=2\n  at x"
    assertEquals(
      "\"main\" prio=5 tid=1 Blocked\n  at a.b(C.kt:1)\n  at d.e(F.kt:2)",
      HangReports.mainThreadSection(trace)
    )
    assertNull(HangReports.mainThreadSection("no threads"))
  }

  @Test
  fun endsWithoutAReportOfOurOwnAreNamed() {
    assertEquals("Absturz (nativer Code)", HangReports.exitKind(ApplicationExitInfo.REASON_CRASH_NATIVE, false))
    assertEquals("Abbruch (zu wenig Speicher)", HangReports.exitKind(ApplicationExitInfo.REASON_LOW_MEMORY, true))
    // Cleared in the background, closed by the person, or a crash already in the log.
    assertNull(HangReports.exitKind(ApplicationExitInfo.REASON_LOW_MEMORY, false))
    assertNull(HangReports.exitKind(ApplicationExitInfo.REASON_USER_REQUESTED, true))
    assertNull(HangReports.exitKind(ApplicationExitInfo.REASON_CRASH, true))
  }

  @Test
  fun theHelpersCrashIsNotTheApps() {
    val kind = "Motiverkennung abgestürzt (App blieb offen)"
    assertEquals(kind, HangReports.exitKind(ApplicationExitInfo.REASON_CRASH_NATIVE, true, helper = true))
    assertEquals(kind, HangReports.exitKind(ApplicationExitInfo.REASON_CRASH, false, helper = true))
    assertNull(HangReports.exitKind(ApplicationExitInfo.REASON_LOW_MEMORY, true, helper = true))
  }

  @Test
  fun exitMessageSaysWhatRanAndHowMuchMemoryItTook() {
    assertEquals(
      "crash, dabei: Freistellen, Speicher 700 MB (rss 900 MB)",
      HangReports.exitMessage("crash", "Freistellen", 700L * 1024, 900L * 1024)
    )
    assertEquals("Android hat die App beendet", HangReports.exitMessage(null, null, 0, 0))
  }

  @Test
  fun nativeFramesKeepsLibrariesAndLeavesMemoryOut() {
    val zero = "\u0000"
    val parts = listOf("SIGSEGV", "/system/lib64/libhwui.so", "my private text", "_ZN7android4View", "ab", "libhwui.so")
    val record = parts.joinToString(zero).encodeToByteArray()
    assertEquals(
      "SIGSEGV\n/system/lib64/libhwui.so\n_ZN7android4View\nlibhwui.so",
      HangReports.nativeFrames(record)
    )
    assertNull(HangReports.nativeFrames("nothing here".encodeToByteArray()))
  }
}
