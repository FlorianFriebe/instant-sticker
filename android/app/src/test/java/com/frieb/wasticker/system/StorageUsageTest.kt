package com.frieb.wasticker.system

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.io.IOException
import java.nio.file.Files

class StorageUsageTest {
  private fun tree(): File {
    val root = Files.createTempDirectory("usage").toFile()
    File(root, "a.bin").writeBytes(ByteArray(10))
    File(root, "sub/deep").mkdirs()
    File(root, "sub/deep/b.bin").writeBytes(ByteArray(25))
    return root
  }

  @Test
  fun sizeCountsAllFiles() {
    assertEquals(35L, StorageUsage.sizeOf(tree()))
  }

  @Test
  fun missingFolderIsZero() {
    assertEquals(0L, StorageUsage.sizeOf(File("/does/not/exist/usage")))
  }

  @Test
  fun clearEmptiesButKeepsFolder() {
    val root = tree()
    assertEquals(35L, StorageUsage.clear(root))
    assertTrue(root.isDirectory)
    assertEquals(0, root.listFiles()!!.size)
  }

  @Test
  fun lowBelowLimit() {
    assertTrue(StorageUsage.isLow(StorageUsage.LOW_SPACE_BYTES - 1))
    assertFalse(StorageUsage.isLow(StorageUsage.LOW_SPACE_BYTES))
  }

  @Test
  fun failedWriteReportsLowSpaceWhenVolumeFilledDuringExport() {
    val writeFailure = IOException("write failed")
    assertTrue(StorageUsage.isNoSpace(writeFailure, 0))
    assertFalse(StorageUsage.isNoSpace(writeFailure, StorageUsage.LOW_SPACE_BYTES))
    assertFalse(StorageUsage.isNoSpace(IllegalArgumentException("invalid source"), 0))
  }

  @Test
  fun freeUpKeepsRecentScratchAndDropsThumbs() {
    val cache = Files.createTempDirectory("cache").toFile()
    val now = 10_000_000L
    File(cache, CacheJanitor.THUMBS_DIR).mkdirs()
    File(cache, "${CacheJanitor.THUMBS_DIR}/t.jpg").writeBytes(ByteArray(7))
    File(cache, "stills").mkdirs()
    val old = File(cache, "stills/old.png").apply { writeBytes(ByteArray(5)) }
    old.setLastModified(now - StorageUsage.RECENT_SCRATCH_MS - 1)
    val fresh = File(cache, "stills/fresh.png").apply { writeBytes(ByteArray(3)) }
    fresh.setLastModified(now - 1_000)
    val other = File(cache, "other.bin").apply { writeBytes(ByteArray(4)) }

    assertEquals(12L, StorageUsage.freeUpCache(cache, now))
    assertFalse(old.exists())
    assertTrue(fresh.exists())
    assertTrue(other.exists())
  }
}
