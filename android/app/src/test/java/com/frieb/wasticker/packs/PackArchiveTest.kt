package com.frieb.wasticker.packs

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

class PackArchiveTest {

  private fun webp(seed: Int): ByteArray =
    "RIFF".toByteArray() + byteArrayOf(20, 0, 0, 0) + "WEBP".toByteArray() + ByteArray(12) { (it + seed).toByte() }

  @Test
  fun roundTripKeepsManifestAndFiles() {
    val files = mapOf("a.webp" to webp(1), "b.webp" to webp(2), "tray.png" to byteArrayOf(1, 2, 3))
    val m = PackArchive.Manifest(
      name = "Montag-Mood",
      animated = true,
      stickers = listOf(PackArchive.Entry("a.webp", listOf("😂")), PackArchive.Entry("b.webp", listOf("🔥", "✨"))),
      tray = "tray.png"
    )
    val out = ByteArrayOutputStream()
    PackArchive.write(out, m) { files.getValue(it) }
    val read = PackArchive.read(ByteArrayInputStream(out.toByteArray()))

    assertEquals(m, read.manifest)
    files.forEach { (name, bytes) -> assertArrayEquals(bytes, read.files[name]) }
  }

  @Test
  fun missingTrayIsDropped() {
    val m = PackArchive.Manifest("X", false, listOf(PackArchive.Entry("a.webp", emptyList())), "tray.png")
    val zip = ByteArrayOutputStream()
    ZipOutputStream(zip).use { z ->
      z.putNextEntry(ZipEntry(PackArchive.MANIFEST)); z.write(PackArchive.manifestJson(m).toByteArray()); z.closeEntry()
      z.putNextEntry(ZipEntry("a.webp")); z.write(webp(0)); z.closeEntry()
    }
    assertNull(PackArchive.read(ByteArrayInputStream(zip.toByteArray())).manifest.tray)
  }

  @Test(expected = PackArchive.InvalidPackException::class)
  fun rejectsArchiveWithoutManifest() {
    val zip = ByteArrayOutputStream()
    ZipOutputStream(zip).use { z -> z.putNextEntry(ZipEntry("a.webp")); z.write(webp(0)); z.closeEntry() }
    PackArchive.read(ByteArrayInputStream(zip.toByteArray()))
  }

  @Test(expected = PackArchive.InvalidPackException::class)
  fun rejectsNonWebpSticker() {
    val m = PackArchive.Manifest("X", false, listOf(PackArchive.Entry("a.webp", emptyList())), null)
    val out = ByteArrayOutputStream()
    PackArchive.write(out, m) { byteArrayOf(1, 2, 3) }
    PackArchive.read(ByteArrayInputStream(out.toByteArray()))
  }

  @Test(expected = PackArchive.InvalidPackException::class)
  fun rejectsPathTraversal() {
    PackArchive.parseManifest("""{"format":1,"name":"X","stickers":[{"file":"../evil.webp"}]}""")
  }

  @Test
  fun safeNames() {
    assertTrue(PackArchive.isSafeName("sticker_1.webp", "webp"))
    assertFalse(PackArchive.isSafeName("dir/a.webp", "webp"))
    assertFalse(PackArchive.isSafeName(".hidden.webp", "webp"))
    assertFalse(PackArchive.isSafeName("a.png", "webp"))
  }

  @Test
  fun nameIsTrimmedAndCapped() {
    val m = PackArchive.parseManifest(
      """{"format":1,"name":"  ${"x".repeat(50)}  ","stickers":[{"file":"a.webp","emojis":["😂","","🔥","✨","🎉"]}]}"""
    )
    assertEquals(32, m.name.length)
    assertEquals(listOf("😂", "🔥"), m.stickers[0].emojis)
  }
}

class PackShareNameTest {
  @Test
  fun safeFileNameKeepsLettersAndReplacesSeparators() {
    assertEquals("Montag-Mood", PackShare.safeFileName("Montag-Mood"))
    assertEquals("Süße_Katzen", PackShare.safeFileName("Süße Katzen"))
    assertEquals("a_b", PackShare.safeFileName("a/b"))
    assertEquals("Sticker-Pack", PackShare.safeFileName("   "))
  }
}
