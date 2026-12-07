package com.frieb.wasticker.packs

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Test
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

class PackBackupTest {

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
  fun roundTripKeepsOrderAndContent() {
    val bytes = backup(listOf("Eins" to packFile("Eins", 1), "Zwei" to packFile("Zwei", 2)))
    val result = PackBackup.read(ByteArrayInputStream(bytes))
    assertEquals(listOf("Eins", "Zwei"), result.packs.map { it.manifest.name })
    assertArrayEquals(webp(2), result.packs[1].files["a.webp"])
    assertEquals(0, result.skipped)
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
    ZipOutputStream(zip).use { z -> z.putNextEntry(ZipEntry("foto.jpg")); z.write(byteArrayOf(1)); z.closeEntry() }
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

  @Test(expected = IllegalArgumentException::class)
  fun emptyBackupIsRefused() {
    backup(emptyList())
  }
}
