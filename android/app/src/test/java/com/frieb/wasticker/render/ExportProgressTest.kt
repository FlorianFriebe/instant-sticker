package com.frieb.wasticker.render

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ExportProgressTest {

  @Test
  fun phasesFollowEachOther() {
    assertEquals(0f, ExportProgress.readFraction(0, 10), 1e-4f)
    assertEquals(ExportProgress.readFraction(10, 10), ExportProgress.cropFraction(0, 10), 1e-4f)
    assertEquals(0.55f, ExportProgress.cropFraction(10, 10), 1e-4f)
    assertEquals(0.55f, ExportProgress.encodeFraction(0, 0, 10), 1e-4f)
    assertEquals(0.92f, ExportProgress.encodeFraction(0, 10, 10), 1e-4f)
  }

  @Test
  fun retriesNeverGoBackwards() {
    var last = ExportProgress.encodeFraction(0, 10, 10)
    for (attempt in 1..5) {
      for (done in 0..10) {
        val f = ExportProgress.encodeFraction(attempt, done, 10)
        assertTrue("attempt $attempt frame $done", f >= last - 1e-5f)
        assertTrue(f < 0.98f + 1e-5f)
        last = f
      }
    }
  }
}
