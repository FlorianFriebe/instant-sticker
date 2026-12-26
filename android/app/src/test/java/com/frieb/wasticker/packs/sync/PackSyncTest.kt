package com.frieb.wasticker.packs.sync

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import com.frieb.wasticker.bridge.StickerProjectStore
import com.frieb.wasticker.packs.PackTrash
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.addEncodedSticker
import com.frieb.wasticker.packs.deleteSticker
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.ByteArrayOutputStream
import java.io.File
import java.net.UnknownHostException

/** Whole sync runs against a Drive folder in memory: what must never disappear. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class PackSyncTest {
  private class FakeDrive : DriveFiles {
    val names = LinkedHashMap<String, String>()
    val bytes = HashMap<String, ByteArray>()
    private var next = 1
    var onUpdate: (String) -> Unit = {}

    override fun list() = names.entries.associate { it.value to it.key }

    override fun download(fileId: String) = bytes.getValue(fileId)

    override fun create(name: String, bytes: ByteArray, mime: String): String {
      val id = "f${next++}"
      names[id] = name
      this.bytes[id] = bytes
      return id
    }

    override fun update(fileId: String, bytes: ByteArray, mime: String) {
      onUpdate(names.getValue(fileId))
      this.bytes[fileId] = bytes
    }

    override fun delete(fileId: String) {
      names.remove(fileId)
      bytes.remove(fileId)
    }

    fun packs() = names.values.count { it.startsWith("pack-") }

    fun projects() = names.values.count { it.startsWith("project-") }
  }

  private lateinit var context: Context
  private val drive = FakeDrive()

  @Before
  fun setUp() {
    context = RuntimeEnvironment.getApplication()
    context.filesDir.listFiles()?.forEach { it.deleteRecursively() }
  }

  /** One opaque colour per number, so no two stickers are the same file. */
  private fun picture(number: Int): ByteArray {
    val bitmap = Bitmap.createBitmap(8, 8, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.rgb(number * 40, 0, 0)) }
    return ByteArrayOutputStream()
      .also { bitmap.compress(Bitmap.CompressFormat.WEBP_LOSSLESS, 100, it) }
      .toByteArray()
  }

  private fun addSticker(number: Int, animated: Boolean = false): StickerPackStore.AddedStickerOutcome {
    val preview = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888)
    return StickerPackStore.addEncodedSticker(context, picture(number), preview, animated, emptyList())
  }

  private fun sync() = PackSync.run(context, drive, "a@example.org")

  private fun packIds() = StickerPackStore.loadPacks(context).map { it.identifier }.toSet()

  private fun damageIndex() {
    val root = StickerPackStore.rootDir(context)
    File(root, "packs_index.json").writeText("{ kaputt")
    File(root, "packs_index.backup.json").writeText("{ kaputt")
  }

  @Test
  fun damagedPackListDeletesNothingAndBringsThePacksBack() {
    addSticker(1)
    addSticker(2, animated = true)
    sync()
    val before = packIds()
    damageIndex()
    val run = sync()
    assertEquals(0, run.deleted)
    assertEquals(2, run.downloaded)
    assertEquals(2, drive.packs())
    assertEquals(before, packIds())
  }

  @Test
  fun packDeletedByHandIsDeletedInDriveEvenWithAnEmptyTrash() {
    val id = addSticker(1).pack.identifier
    sync()
    StickerPackStore.deletePack(context, id)
    PackTrash.empty(context)
    assertEquals(1, sync().deleted)
    assertEquals(0, drive.packs())
    assertEquals(0, sync().downloaded)
  }

  @Test
  fun newPackNeverTakesTheIdentifierOfADeletedOne() {
    val first = addSticker(1).pack
    StickerPackStore.deletePack(context, first.identifier)
    val second = addSticker(2).pack
    assertFalse(first.identifier == second.identifier)
    assertFalse(first.name == second.name)
  }

  @Test
  fun oneBrokenPackDoesNotStopTheOthers() {
    val a = addSticker(1).pack.identifier
    val b = addSticker(2, animated = true).pack.identifier
    sync()
    addSticker(3)
    addSticker(4, animated = true)
    drive.onUpdate = { if (it == "pack-$a.zip") throw IllegalStateException("kaputt") }
    val run = sync()
    assertEquals(1, run.failed)
    assertEquals(1, run.uploaded)
    drive.onUpdate = {}
    val again = sync()
    assertEquals(0, again.failed)
    assertEquals(1, again.uploaded)
    assertEquals(setOf(a, b), packIds())
  }

  @Test
  fun missingConnectionStopsTheRun() {
    addSticker(1)
    sync()
    addSticker(2)
    drive.onUpdate = { throw UnknownHostException("offline") }
    assertThrows(UnknownHostException::class.java) { sync() }
  }

  @Test
  fun editingComesBackWithAStickerFromTheTrash() {
    addSticker(1)
    val added = addSticker(2)
    val pack = added.pack.identifier
    val file = added.entry.fileName
    val json = """{"version":1,"galleryUri":"content://x","original":{"uri":"content://x/1"},"settings":{}}"""
      .replace("content://x/1", "data:,")
    assertTrue(StickerProjectStore.save(context, pack, file, json))
    sync()
    assertEquals(1, drive.projects())
    StickerPackStore.deleteSticker(context, pack, file)
    StickerProjectStore.prune(context)
    sync()
    assertEquals(1, drive.projects())
    PackTrash.restore(context, PackTrash.list(context).single().id)
    assertNotNull(StickerProjectStore.load(context, pack, file))

    // The pack is gone meanwhile: the sticker comes back in a new one, still editable.
    StickerPackStore.deleteSticker(context, pack, file)
    val entry = PackTrash.list(context).single()
    StickerPackStore.deletePack(context, pack)
    val newPack = PackTrash.restore(context, entry.id)
    val restored = StickerPackStore.getPackById(context, newPack)!!.stickers.first { !it.isPlaceholder }
    assertNotNull(StickerProjectStore.load(context, newPack, restored.fileName))
  }
}
