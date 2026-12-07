package com.frieb.wasticker.system

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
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
}
