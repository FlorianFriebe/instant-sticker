package com.frieb.wasticker.packs

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

class PackBackupTest {
  @get:Rule val temp = TemporaryFolder()

  private fun webp(seed: Int): ByteArray =
    "RIFF".toByteArray() + byteArrayOf(20, 0, 0, 0) + "WEBP".toByteArray() + ByteArray(12) { (it + seed).toByte() }

  private fun packFile(name: String, seed: Int): ByteArray {
    val m = PackArchive.Manifest(name, false, listOf(PackArchive.Entry("a.webp", listOf("😂"))), null)
    val out = ByteArrayOutputStream()
    PackArchive.write(out, m) { webp(seed) }
    return out.toByteArray()
  }

  private fun backup(packs: List<Pair<String, ByteArray>>): ByteArray =
    ByteArrayOutputStream().also { PackBackup.write(it, packs) }.toByteArray()

  @Test
  fun readFailureClosesSourceAndPropagatesError() {
    val failure = IOException("read failed")
    val input = object : ByteArrayInputStream(byteArrayOf()) {
      var closed = false

      override fun read(buffer: ByteArray, off: Int, len: Int): Int = throw failure

      override fun close() {
        closed = true
      }
    }
    assertEquals(failure, assertThrows(IOException::class.java) { PackBackup.read(input) })
    assertTrue(input.closed)
  }

  @Test
  fun roundTripKeepsOrderAndContent() {
    val bytes = backup(listOf("Eins" to packFile("Eins", 1), "Zwei" to packFile("Zwei", 2)))
    val result = PackBackup.read(ByteArrayInputStream(bytes))
    assertEquals(listOf("Eins", "Zwei"), result.packs.map { it.manifest.name })
    assertArrayEquals(webp(2), result.packs[1].files["a.webp"])
    assertEquals(0, result.skipped)
  }

  /** Copies [bytes] entry by entry; [change] may swap an entry's content or drop it (null). */
  private fun rewrite(bytes: ByteArray, change: (String, ByteArray) -> ByteArray?): ByteArray {
    val out = ByteArrayOutputStream()
    ZipInputStream(ByteArrayInputStream(bytes)).use { zin ->
      ZipOutputStream(out).use { zout ->
        while (true) {
          val e = zin.nextEntry ?: break
          val data = change(e.name, zin.readBytes()) ?: continue
          zout.putNextEntry(ZipEntry(e.name))
          zout.write(data)
          zout.closeEntry()
        }
      }
    }
    return out.toByteArray()
  }

  @Test
  fun backupEndsWithChecksums() {
    val names = mutableListOf<String>()
    rewrite(backup(listOf("Eins" to packFile("Eins", 1)))) { name, data -> data.also { names += name } }
    assertEquals(PackBackup.CHECKSUMS, names.last())
  }

  @Test
  fun changedPackIsSkippedByItsChecksum() {
    val bytes = backup(listOf("Eins" to packFile("Eins", 1), "Zwei" to packFile("Zwei", 2)))
    // Still a valid pack file, but not the one that was saved.
    val swapped = rewrite(bytes) { name, data ->
      if (name ==
        "pack_002.stickerpack.zip"
      ) {
        packFile("Fremd", 9)
      } else {
        data
      }
    }
    val result = PackBackup.read(ByteArrayInputStream(swapped))
    assertEquals(listOf("Eins"), result.packs.map { it.manifest.name })
    assertEquals(1, result.skipped)
  }

  @Test
  fun changedIndexRejectsTheBackup() {
    val bytes = backup(listOf("Eins" to packFile("Eins", 1)))
    val changed = rewrite(bytes) { name, data ->
      if (name == PackBackup.INDEX) String(data).replace("Eins", "Zwei").toByteArray() else data
    }
    assertThrows(PackBackup.InvalidBackupException::class.java) { PackBackup.read(ByteArrayInputStream(changed)) }
  }

  @Test
  fun backupWithoutChecksumsStillReads() {
    val bytes = backup(listOf("Eins" to packFile("Eins", 1)))
    val old = rewrite(bytes) { name, data -> if (name == PackBackup.CHECKSUMS) null else data }
    assertEquals(1, PackBackup.read(ByteArrayInputStream(old)).packs.size)
  }

  @Test
  fun brokenPackIsSkipped() {
    val bytes = backup(listOf("Gut" to packFile("Gut", 1), "Kaputt" to byteArrayOf(1, 2, 3)))
    val result = PackBackup.read(ByteArrayInputStream(bytes))
    assertEquals(1, result.packs.size)
    assertEquals(1, result.skipped)
  }

  @Test
  fun singlePackFileIsAccepted() {
    val result = PackBackup.read(ByteArrayInputStream(packFile("Allein", 3)))
    assertEquals("Allein", result.packs.single().manifest.name)
  }

  @Test(expected = PackBackup.InvalidBackupException::class)
  fun randomZipIsRejected() {
    val zip = ByteArrayOutputStream()
    ZipOutputStream(zip).use { z ->
      z.putNextEntry(ZipEntry("foto.jpg"))
      z.write(byteArrayOf(1))
      z.closeEntry()
    }
    PackBackup.read(ByteArrayInputStream(zip.toByteArray()))
  }

  @Test(expected = PackBackup.InvalidBackupException::class)
  fun newerFormatIsRejected() {
    PackBackup.parseIndex("""{"format": 99, "packs": []}""")
  }

  @Test
  fun unsafeNamesInIndexAreIgnored() {
    val files = PackBackup.parseIndex(
      """{"format": 1, "packs": [{"file": "../evil.zip"}, {"file": "pack_001.stickerpack.zip"}]}"""
    )
    assertEquals(listOf("pack_001.stickerpack.zip"), files)
  }

  @Test
  fun rejectsTraversalInProjectEntries() {
    val out = ByteArrayOutputStream()
    ZipOutputStream(out).use { zip ->
      zip.putNextEntry(ZipEntry("projects/pack_001.stickerpack.zip/a.webp/../../outside"))
      zip.write(byteArrayOf(1))
    }
    val staging = temp.newFolder()
    assertThrows(PackBackup.InvalidBackupException::class.java) {
      PackBackup.read(ByteArrayInputStream(out.toByteArray()), staging)
    }
    assertTrue(staging.listFiles().orEmpty().isEmpty())
  }

  @Test
  fun rejectsProjectMediaWithoutProjectJson() {
    val source = temp.newFile().apply { writeBytes(byteArrayOf(1)) }
    val out = ByteArrayOutputStream().also {
      PackBackup.write(it, listOf("Eins" to packFile("Eins", 1)), null) { _, write ->
        write("a.webp/photo.jpg", source)
      }
    }

    assertThrows(PackBackup.InvalidBackupException::class.java) {
      PackBackup.read(ByteArrayInputStream(out.toByteArray()), temp.newFolder())
    }
  }

  @Test
  fun rejectsProjectThatDoesNotBelongToAStickerInThePack() {
    val source = temp.newFile().apply { writeText("{}") }
    val out = ByteArrayOutputStream().also {
      PackBackup.write(it, listOf("Eins" to packFile("Eins", 1)), null) { _, write ->
        write("b.webp/project.json", source)
      }
    }

    assertThrows(PackBackup.InvalidBackupException::class.java) {
      PackBackup.read(ByteArrayInputStream(out.toByteArray()), temp.newFolder())
    }
  }

  @Test(expected = IllegalArgumentException::class)
  fun emptyBackupIsRefused() {
    backup(emptyList())
  }

  @Test
  fun settingsTravelWithAFullBackup() {
    val settings = BackupSettings.toJson(BackupSettings.Snapshot(mapOf("myStyle" to "{}"), "dark", false, true))
    val bytes = ByteArrayOutputStream().also { PackBackup.write(it, listOf("Eins" to packFile("Eins", 1)), settings) }
    val result = PackBackup.read(ByteArrayInputStream(bytes.toByteArray()))
    assertEquals("Eins", result.packs.single().manifest.name)
    assertEquals(settings, result.settings)
  }

  @Test
  fun backupFromAnOlderAppStillReads() {
    val zip = ByteArrayOutputStream()
    ZipOutputStream(zip).use { z ->
      z.putNextEntry(ZipEntry(PackBackup.INDEX))
      z.write("""{"format": 1, "packs": [{"file": "pack_001.stickerpack.zip", "name": "Alt"}]}""".toByteArray())
      z.closeEntry()
      z.putNextEntry(ZipEntry("pack_001.stickerpack.zip"))
      z.write(packFile("Alt", 4))
      z.closeEntry()
    }
    val result = PackBackup.read(ByteArrayInputStream(zip.toByteArray()))
    assertEquals("Alt", result.packs.single().manifest.name)
    assertEquals(null, result.settings)
  }
}
