package com.frieb.wasticker.bridge

import com.frieb.wasticker.system.StorageUsage
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test
import java.io.ByteArrayInputStream
import java.io.IOException
import java.io.InputStream
import java.nio.file.Files

class SharedMediaFailureTest {
  @Test
  fun copyLeavesTheWholeFileAndNoStagingFile() {
    val dir = Files.createTempDirectory("shared").toFile()
    val target = java.io.File(dir, "in_1.png")
    SharedMediaFailure.copyAtomically(ByteArrayInputStream(ByteArray(4096) { it.toByte() }), target)
    assertEquals(4096L, target.length())
    assertEquals(listOf("in_1.png"), dir.list()!!.toList())
  }

  @Test
  fun failedCopyLeavesNothingBehind() {
    val dir = Files.createTempDirectory("shared").toFile()
    val target = java.io.File(dir, "in_2.mp4")
    // The other app stops serving the file halfway, like a full disk or revoked access.
    val breaking =
      object : InputStream() {
        private var left = 2048

        override fun read(): Int = if (left-- > 0) 7 else throw IOException("read failed")
      }
    try {
      SharedMediaFailure.copyAtomically(breaking, target)
      fail("copy should fail")
    } catch (_: IOException) {
    }
    assertFalse(target.exists())
    assertTrue(dir.list()!!.isEmpty())
  }

  @Test
  fun namesFullStorageAndUnreadableFiles() {
    assertEquals(SharedMediaFailure.STORAGE_LOW, SharedMediaFailure.message(IOException("write failed"), 0))
    assertEquals(
      SharedMediaFailure.UNREADABLE,
      SharedMediaFailure.message(IOException("read failed"), StorageUsage.LOW_SPACE_BYTES * 4),
    )
    assertEquals(SharedMediaFailure.UNREADABLE, SharedMediaFailure.message(SecurityException("no access"), 0))
  }
}
