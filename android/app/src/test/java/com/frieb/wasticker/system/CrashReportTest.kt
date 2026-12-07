package com.frieb.wasticker.system

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CrashReportTest {

  private val meta = linkedMapOf("App" to "2.1.53 (53)", "Gerät" to "Test Phone")

  @Test
  fun formatContainsHeaderMessageAndStack() {
    val entry = CrashReport.format("Absturz (main)", "boom", "at a.b(c.kt:1)", meta, 0L)
    assertTrue(entry.startsWith("Zeit: 1970-01-01 00:00:00 UTC\nArt: Absturz (main)\n"))
    assertTrue(entry.contains("App: 2.1.53 (53)\n"))
    assertTrue(entry.contains("Fehler: boom\n"))
    assertTrue(entry.endsWith("at a.b(c.kt:1)"))
  }

  @Test
  fun blankMessageGetsPlaceholder() {
    val entry = CrashReport.format("JS", "  ", null, emptyMap(), 0L)
    assertTrue(entry.contains("Fehler: (keine Meldung)"))
  }

  @Test
  fun hugeEntryIsCut() {
    val entry = CrashReport.format("JS", "x", "y".repeat(100_000), meta, 0L)
    assertTrue(entry.length < CrashReport.MAX_ENTRY_CHARS + 20)
    assertTrue(entry.endsWith("(gekürzt)"))
  }

  @Test
  fun prependPutsNewestFirstAndCounts() {
    var log: String? = null
    log = CrashReport.prepend(log, "first")
    log = CrashReport.prepend(log, "second")
    assertTrue(log.startsWith("second"))
    assertEquals(2, CrashReport.count(log))
    assertEquals(0, CrashReport.count(null))
    assertEquals(0, CrashReport.count(""))
  }

  @Test
  fun prependDropsOldestWhenTooLong() {
    var log: String? = null
    for (i in 1..10) log = CrashReport.prepend(log, "entry$i-" + "z".repeat(40), maxChars = 200)
    assertTrue(log!!.length <= 200)
    assertTrue(log.startsWith("entry10-"))
    assertFalse(log.contains("entry1-"))
  }

  @Test
  fun singleEntryLongerThanLimitIsKept() {
    val log = CrashReport.prepend("old", "n".repeat(300), maxChars = 100)
    assertEquals(1, CrashReport.count(log))
  }

  @Test
  fun stackOfIncludesExceptionType() {
    val stack = CrashReport.stackOf(IllegalStateException("kaputt"))
    assertTrue(stack.startsWith("java.lang.IllegalStateException: kaputt"))
  }
}
