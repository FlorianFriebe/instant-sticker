package com.frieb.wasticker.packs.sync

import android.content.Context
import android.graphics.Bitmap
import com.frieb.wasticker.packs.PackArchive
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.addEncodedSticker
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertThrows
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.io.IOException

/** A download from Drive replaces a pack only once it is written in full (#219). */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SyncedPacksTest {
  private lateinit var context: Context

  @Before
  fun setUp() {
    context = RuntimeEnvironment.getApplication()
    File(context.filesDir, "sticker_packs").deleteRecursively()
  }

  private fun addSticker(bytes: ByteArray): StickerPackStore.AddedStickerOutcome {
    val preview = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888)
    try {
      return StickerPackStore.addEncodedSticker(context, bytes, preview, false, emptyList())
    } finally {
      preview.recycle()
    }
  }

  @Test
  fun brokenDownloadKeepsTheOldStickersAndIndex() {
    val original = byteArrayOf(1, 2, 3)
    val added = addSticker(original)
    val id = added.pack.identifier
    val name = added.entry.fileName
    val indexBefore = StickerPackStore.loadPacks(context)
    // The second sticker's bytes are missing, as if the download broke off.
    val manifest =
      PackArchive.Manifest(
        "Neu",
        false,
        listOf(PackArchive.Entry(name, emptyList()), PackArchive.Entry("b.webp", emptyList())),
        null,
      )
    val broken = PackArchive.Contents(manifest, mapOf(name to byteArrayOf(9, 9, 9, 9)))

    assertThrows(NoSuchElementException::class.java) { SyncedPacks.put(context, id, broken) }

    val dir = StickerPackStore.packDir(context, id)
    assertArrayEquals(original, File(dir, name).readBytes())
    assertFalse(File(dir, SyncedPacks.STAGING).exists())
    assertEquals(indexBefore, StickerPackStore.loadPacks(context))
  }

  @Test
  fun completeDownloadReplacesThePack() {
    val added = addSticker(byteArrayOf(1, 2, 3))
    val id = added.pack.identifier
    val name = added.entry.fileName
    val manifest =
      PackArchive.Manifest(
        "Neu",
        false,
        listOf(PackArchive.Entry(name, listOf("🔥")), PackArchive.Entry("b.webp", emptyList())),
        null,
      )
    val fresh = PackArchive.Contents(manifest, mapOf(name to byteArrayOf(7, 7), "b.webp" to byteArrayOf(8)))

    val names = SyncedPacks.put(context, id, fresh)

    val dir = StickerPackStore.packDir(context, id)
    val replacement = names.getValue(name)
    assertNotEquals(name, replacement)
    assertFalse(File(dir, name).exists())
    assertArrayEquals(byteArrayOf(7, 7), File(dir, replacement).readBytes())
    assertArrayEquals(byteArrayOf(8), File(dir, "b.webp").readBytes())
    assertFalse(File(dir, SyncedPacks.STAGING).exists())
    val pack = StickerPackStore.getPackById(context, id)!!
    assertEquals("Neu", pack.name)
    assertEquals(listOf(replacement, "b.webp"), pack.stickers.filter { !it.isPlaceholder }.map { it.fileName })
  }

  @Test
  fun indexWriteFailureKeepsTheOriginalPackFiles() {
    val added = addSticker(byteArrayOf(1, 2, 3))
    val id = added.pack.identifier
    val name = added.entry.fileName
    val dir = added.stickerFile.parentFile!!
    val before = dir.list()!!.toSet()
    val indexBefore = StickerPackStore.loadPacks(context)
    File(StickerPackStore.rootDir(context), "packs_index.json.new").apply {
      mkdir()
      File(this, "block").writeText("busy")
    }
    val manifest = PackArchive.Manifest("Neu", false, listOf(PackArchive.Entry(name, emptyList())), "tray.png")
    val files = mapOf(name to byteArrayOf(8), "tray.png" to byteArrayOf(9))

    assertThrows(IOException::class.java) { SyncedPacks.put(context, id, PackArchive.Contents(manifest, files)) }

    assertEquals(indexBefore, StickerPackStore.loadPacks(context))
    assertEquals(before, dir.list()!!.toSet())
    assertArrayEquals(byteArrayOf(1, 2, 3), added.stickerFile.readBytes())
  }
}
