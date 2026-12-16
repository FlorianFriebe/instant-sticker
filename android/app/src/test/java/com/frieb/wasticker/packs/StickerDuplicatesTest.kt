package com.frieb.wasticker.packs

import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder

/** Checks that duplicate discovery compares file contents and skips missing stickers. */
class StickerDuplicatesTest {
  @get:Rule val folder = TemporaryFolder()

  @Test
  fun groupsSameBytesAcrossPacks() {
    val a = folder.newFile().apply { writeText("same") }
    val b = folder.newFile().apply { writeText("same") }
    val other = folder.newFile().apply { writeText("else") }
    val missing = folder.newFile().apply { delete() }
    assertEquals(
      listOf(listOf("pack-a/a.webp", "pack-b/b.webp")),
      StickerDuplicates.find(mapOf("pack-a/a.webp" to a, "pack-b/b.webp" to b, "other" to other, "gone" to missing))
    )
  }
}
