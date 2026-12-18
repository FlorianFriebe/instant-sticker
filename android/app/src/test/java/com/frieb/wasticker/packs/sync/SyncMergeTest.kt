package com.frieb.wasticker.packs.sync

import com.frieb.wasticker.packs.PackArchive
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class SyncMergeTest {
  private fun webp(seed: Int) = byteArrayOf(seed.toByte(), 1, 2)

  private fun pack(name: String, vararg stickers: Pair<String, Int>): PackArchive.Contents =
    PackArchive.Contents(
      PackArchive.Manifest(name, false, stickers.map { PackArchive.Entry(it.first, listOf("😂")) }, null),
      stickers.associate { it.first to webp(it.second) },
    )

  @Test
  fun keepsLocalOrderThenAddsNewOnesOnce() {
    val local = pack("Hier", "a.webp" to 1, "b.webp" to 2)
    val remote = pack("Dort", "a.webp" to 1, "c.webp" to 3)
    val r = SyncMerge.merge(local, remote)
    assertEquals(listOf("a.webp", "b.webp", "c.webp"), r.merged.manifest.stickers.map { it.fileName })
    assertEquals("Hier", r.merged.manifest.name)
    assertNull(r.overflow)
  }

  @Test
  fun sameFileNameWithOtherPictureIsRenamed() {
    val local = pack("P", "a.webp" to 1)
    val remote = pack("P", "a.webp" to 9)
    val r = SyncMerge.merge(local, remote)
    assertEquals(listOf("a.webp", "2_a.webp"), r.merged.manifest.stickers.map { it.fileName })
    assertArrayEquals(webp(9), r.merged.files["2_a.webp"])
  }

  @Test
  fun samePictureWithDifferentSoundKeepsBoth() {
    fun withSound(seed: Int): PackArchive.Contents =
      PackArchive.Contents(
        PackArchive.Manifest("P", false, listOf(PackArchive.Entry("a.webp", emptyList(), "a.opus")), null),
        mapOf("a.webp" to webp(1), "a.opus" to byteArrayOf(seed.toByte())),
      )
    val merged = SyncMerge.merge(withSound(1), withSound(2)).merged
    assertEquals(2, merged.manifest.stickers.size)
    val sounds = merged.manifest.stickers.map { merged.files.getValue(it.soundFile!!).single() }
    assertEquals(listOf(1.toByte(), 2.toByte()), sounds)
  }

  @Test
  fun moreThanFitsGoesToOverflow() {
    val local = pack("P", "a.webp" to 1, "b.webp" to 2)
    val remote = pack("P", "c.webp" to 3, "d.webp" to 4)
    val r = SyncMerge.merge(local, remote, max = 3)
    assertEquals(3, r.merged.manifest.stickers.size)
    assertEquals(listOf("d.webp"), r.overflow!!.manifest.stickers.map { it.fileName })
    assertArrayEquals(webp(4), r.overflow!!.files["d.webp"])
  }
}
