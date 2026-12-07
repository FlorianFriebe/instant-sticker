package com.frieb.wasticker.system

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.nio.file.Files

class CacheJanitorTest {
  private val day = CacheJanitor.SCRATCH_MAX_AGE_MS

  @Test
  fun scratchOlderThanADayIsStale() {
    val now = 10 * day
    val fresh = CacheJanitor.Entry("a", now - day / 2, 1)
    val old = CacheJanitor.Entry("b", now - 2 * day, 1)
    assertEquals(listOf(old), CacheJanitor.staleScratch(listOf(fresh, old), now))
  }

  @Test
  fun thumbsUnderBudgetStay() {
    val entries = listOf(CacheJanitor.Entry("a", 1, 40), CacheJanitor.Entry("b", 2, 40))
    assertTrue(CacheJanitor.thumbsOverBudget(entries, maxBytes = 100).isEmpty())
  }

  @Test
  fun thumbsOverBudgetLoseOldestFirst() {
    val a = CacheJanitor.Entry("a", 3, 40)
    val b = CacheJanitor.Entry("b", 1, 40)
    val c = CacheJanitor.Entry("c", 2, 40)
    assertEquals(listOf(b), CacheJanitor.thumbsOverBudget(listOf(a, b, c), maxBytes = 100))
  }

  @Test
  fun sweepDeletesOnlyOldScratchFiles() {
    val cache = Files.createTempDirectory("cache").toFile()
    val now = 10 * day
    val dir = File(cache, "cutouts").apply { mkdirs() }
    val old = File(dir, "old.png").apply { writeText("x") }
    old.setLastModified(now - 2 * day)
    val fresh = File(dir, "fresh.png").apply { writeText("x") }
    fresh.setLastModified(now - 60_000)
    val other = File(cache, "something_else").apply { mkdirs() }
    val keep = File(other, "keep.bin").apply { writeText("x") }
    keep.setLastModified(now - 5 * day)

    assertEquals(1, CacheJanitor.sweep(cache, now))
    assertFalse(old.exists())
    assertTrue(fresh.exists())
    assertTrue(keep.exists())
    cache.deleteRecursively()
  }
}
