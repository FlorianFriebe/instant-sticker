package com.frieb.wasticker.render

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ExportCancelTest {
  @Test
  fun guardPassesReportsUntilCancelled() {
    val cancel = ExportCancel()
    val seen = mutableListOf<Int>()
    val progress = cancel.guard { _, _, done, _ -> seen.add(done) }
    progress.report(0.1f, "read", 1, 10)
    progress.report(0.2f, "read", 2, 10)
    cancel.request()
    var thrown = false
    try {
      progress.report(0.3f, "read", 3, 10)
    } catch (_: ExportCancelledException) {
      thrown = true
    }
    assertTrue(thrown)
    assertEquals(listOf(1, 2), seen)
  }

  @Test
  fun resetAllowsTheNextExport() {
    val cancel = ExportCancel()
    cancel.request()
    assertTrue(cancel.isRequested)
    cancel.reset()
    assertFalse(cancel.isRequested)
    cancel.check()
  }
}
