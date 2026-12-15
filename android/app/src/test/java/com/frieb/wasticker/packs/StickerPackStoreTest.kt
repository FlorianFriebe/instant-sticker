package com.frieb.wasticker.packs

import android.content.Context
import android.graphics.Bitmap
import com.frieb.wasticker.render.ExportCancel
import com.frieb.wasticker.render.ExportCancelledException
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.io.IOException
import java.util.concurrent.CountDownLatch
import java.util.concurrent.ExecutionException
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/** The pack index must never be lost: atomic save, last good copy, damaged files kept aside. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class StickerPackStoreTest {
  private lateinit var context: Context
  private lateinit var root: File

  private fun index() = File(root, "packs_index.json")

  private fun backup() = File(root, "packs_index.backup.json")

  @Before
  fun setUp() {
    context = RuntimeEnvironment.getApplication()
    root = File(context.filesDir, "sticker_packs")
    root.deleteRecursively()
  }

  @Test
  fun failedReplacementKeepsOriginalStickerAndIndex() {
    val preview = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888)
    try {
      val original = byteArrayOf(1, 2, 3)
      val first = StickerPackStore.addEncodedSticker(context, original, preview, false, emptyList())
      val before = index().readBytes()
      val dir = first.stickerFile.parentFile!!
      val files = dir.list()!!.toSet()
      // Block index staging even if a read tries to remove a stale staging file.
      val blocked = File(root, "packs_index.json.new")
      assertTrue(blocked.mkdir())
      File(blocked, "keep").writeText("busy")
      val companion = File(root, "pending-project.json")

      assertThrows(IOException::class.java) {
        StickerPackStore.addEncodedSticker(
          context,
          byteArrayOf(4),
          preview,
          false,
          emptyList(),
          first.pack.identifier,
          first.entry.fileName,
          stageCompanion = { _, _ ->
            companion.writeText("{}")
            val discard: () -> Unit = { companion.delete() }
            discard
          },
        )
      }
      assertArrayEquals(before, index().readBytes())
      assertArrayEquals(before, backup().readBytes())
      assertArrayEquals(original, first.stickerFile.readBytes())
      assertEquals(files, dir.list()!!.toSet())
      assertFalse(companion.exists())
      assertEquals(first.entry.fileName, StickerPackStore.loadPacks(context).single().stickers.first().fileName)
    } finally {
      preview.recycle()
    }
  }

  @Test
  fun cancellationWhileWaitingForPackLockLeavesStickerAndIndexUnchanged() {
    val preview = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888)
    val worker = Executors.newSingleThreadExecutor()
    try {
      val original = byteArrayOf(1, 2, 3)
      val added = StickerPackStore.addEncodedSticker(context, original, preview, false, emptyList())
      val before = index().readBytes()
      val cancel = ExportCancel()
      val exporting = CountDownLatch(1)
      val result = synchronized(StickerPackStore) {
        val pending = worker.submit {
          exporting.countDown()
          StickerPackStore.addEncodedSticker(
            context,
            byteArrayOf(4),
            preview,
            false,
            emptyList(),
            added.pack.identifier,
            added.entry.fileName,
            beforeWrite = cancel::check
          )
        }
        assertTrue(exporting.await(5, TimeUnit.SECONDS))
        cancel.request()
        pending
      }

      val failure = assertThrows(ExecutionException::class.java) {
        result.get(5, TimeUnit.SECONDS)
      }
      assertTrue(failure.cause is ExportCancelledException)
      assertArrayEquals(original, added.stickerFile.readBytes())
      assertArrayEquals(before, index().readBytes())
    } finally {
      worker.shutdownNow()
      preview.recycle()
    }
  }

  @Test
  fun failedDeletionsRetainIndexedMedia() {
    val preview = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888)
    try {
      val original = byteArrayOf(1, 2, 3)
      val added = StickerPackStore.addEncodedSticker(context, original, preview, false, emptyList())
      val id = added.pack.identifier
      val before = index().readBytes()
      val blocked = File(root, "packs_index.json.new")
      assertTrue(blocked.mkdir())
      File(blocked, "keep").writeText("busy")

      assertThrows(IOException::class.java) {
        StickerPackStore.deletePack(context, id)
      }
      assertThrows(IOException::class.java) {
        StickerPackStore.deleteSticker(context, id, added.entry.fileName)
      }
      assertArrayEquals(original, added.stickerFile.readBytes())
      assertArrayEquals(before, index().readBytes())
      assertTrue(PackTrash.list(context).isEmpty())
    } finally {
      preview.recycle()
    }
  }

  @Test
  fun interruptedDeletionShowsTrashOnlyAfterIndexCommit() {
    val preview = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888)
    try {
      val original = byteArrayOf(1, 2, 3)
      val added = StickerPackStore.addEncodedSticker(context, original, preview, false, emptyList())
      val id = added.pack.identifier
      val source = StickerPackStore.packDir(context, id)
      val staged = checkNotNull(PackTrash.stagePack(context, added.pack, source))
      assertTrue(PackTrash.list(context).isEmpty())
      assertArrayEquals(original, added.stickerFile.readBytes())

      // Simulate process death directly after writing the new index.
      StickerPackStore.savePacks(context, emptyList())
      assertEquals(staged.name, PackTrash.list(context).single().id)
      source.deleteRecursively()
      assertFalse(added.stickerFile.exists())
      assertEquals(id, PackTrash.restore(context, staged.name))
      assertArrayEquals(original, added.stickerFile.readBytes())
    } finally {
      preview.recycle()
    }
  }

  @Test
  fun corruptTrashMetadataDoesNotDeleteSavedMedia() {
    val preview = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888)
    try {
      val original = byteArrayOf(1, 2, 3)
      val added = StickerPackStore.addEncodedSticker(context, original, preview, false, emptyList())
      StickerPackStore.deletePack(context, added.pack.identifier)
      val trash = File(context.filesDir, "pack_trash").listFiles()!!.single()
      File(trash, "entry.json").writeText("{broken")

      assertTrue(PackTrash.list(context).isEmpty())
      assertArrayEquals(original, File(trash, added.entry.fileName).readBytes())
    } finally {
      preview.recycle()
    }
  }

  @Test
  fun savedPacksLoadAgain() {
    StickerPackStore.createCustomPack(context, "Katzen", animated = false)
    StickerPackStore.createCustomPack(context, "Hunde", animated = true)
    assertEquals(listOf("Katzen", "Hunde"), StickerPackStore.loadPacks(context).map { it.name })
  }

  @Test
  fun keepsThePreviousVersionAsBackup() {
    StickerPackStore.createCustomPack(context, "Katzen", animated = false)
    StickerPackStore.createCustomPack(context, "Hunde", animated = false)
    assertTrue(backup().readText().contains("Katzen"))
    assertTrue(!backup().readText().contains("Hunde"))
  }

  @Test
  fun damagedIndexFallsBackToBackupAndIsKeptAside() {
    StickerPackStore.createCustomPack(context, "Katzen", animated = false)
    StickerPackStore.createCustomPack(context, "Hunde", animated = false)
    index().writeText("{kaputt")

    assertEquals(listOf("Katzen"), StickerPackStore.loadPacks(context).map { it.name })
    assertTrue(damagedFiles().single().readText() == "{kaputt")
  }

  @Test
  fun damagedIndexWithoutBackupIsNeverOverwritten() {
    root.mkdirs()
    index().writeText("{kaputt")

    assertTrue(StickerPackStore.loadPacks(context).isEmpty())
    StickerPackStore.createCustomPack(context, "Neu", animated = false)

    assertEquals("{kaputt", damagedFiles().single().readText())
    assertEquals(listOf("Neu"), StickerPackStore.loadPacks(context).map { it.name })
  }

  @Test
  fun repairOnLoadIsSavedOnce() {
    val pack = StickerPackStore.createCustomPack(context, "Katzen", animated = false)
    val dir = StickerPackStore.packDir(context, pack.identifier)
    File(dir, pack.stickers.first().fileName).delete()

    val first = StickerPackStore.loadPacks(context).single().stickers.map { it.fileName }
    val filesAfterFirst = dir.list()!!.toSet()
    val second = StickerPackStore.loadPacks(context).single().stickers.map { it.fileName }

    assertEquals(3, first.size)
    assertEquals(first, second)
    assertEquals(filesAfterFirst, dir.list()!!.toSet())
  }

  private fun damagedFiles() = root.listFiles()!!.filter { it.name.startsWith("packs_index.damaged-") }

  @Test
  fun numberedPlaceholdersAreDrawnAgainOnce() {
    StickerPackStore.createCustomPack(context, "Katzen", animated = false)
    val pack = StickerPackStore.loadPacks(context).single()
    assertTrue(pack.stickers.all { it.isPlaceholder && it.fileName.startsWith("placeholder2_") })
    // A pack from an older version: its placeholders have the old names.
    val dir = File(root, pack.identifier)
    val first = pack.stickers[0]
    val oldName = "placeholder_1_123.webp"
    File(dir, first.fileName).renameTo(File(dir, oldName))
    pack.stickers[0] = first.copy(fileName = oldName)
    val version = pack.imageDataVersion
    assertTrue(StickerPackStore.ensurePackIntegrity(context, pack))
    assertTrue(pack.stickers[0].fileName.startsWith("placeholder2_"))
    assertTrue(File(dir, pack.stickers[0].fileName).exists())
    assertTrue(!File(dir, oldName).exists())
    assertTrue(pack.imageDataVersion > version)
    // Nothing left to change the second time.
    assertTrue(!StickerPackStore.ensurePackIntegrity(context, pack))
  }
}
