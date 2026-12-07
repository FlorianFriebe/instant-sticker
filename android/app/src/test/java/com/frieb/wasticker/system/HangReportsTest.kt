package com.frieb.wasticker.system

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
}
