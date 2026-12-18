package com.frieb.wasticker.bridge

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import com.facebook.react.bridge.JavaOnlyMap
import com.frieb.wasticker.packs.PackArchive
import com.frieb.wasticker.packs.PackBackup
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.StickerShare
import com.frieb.wasticker.packs.addEncodedSticker
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException

/** "Wieder bearbeiten" (#216): the project of a saved sticker keeps its own copies of the media. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class StickerProjectStoreTest {
  private lateinit var context: Context
  private lateinit var source: File

  @Before
  fun setUp() {
    context = RuntimeEnvironment.getApplication()
    File(context.filesDir, "sticker-projects").deleteRecursively()
    StickerPackStore.rootDir(context).deleteRecursively()
    source = File(context.cacheDir, "photo.jpg").apply { writeBytes(byteArrayOf(1, 2, 3)) }
    File(StickerPackStore.rootDir(context), "pack1").mkdirs()
    File(File(StickerPackStore.rootDir(context), "pack1"), "s1.webp").writeBytes(byteArrayOf(9))
  }

  private fun draft(uri: String) = JSONObject()
    .put("version", 1)
    .put("galleryUri", "content://media/external/images/1")
    .put("original", JSONObject().put("uri", uri).put("kind", "static"))
    .put("settings", JSONObject().put("style", JSONObject().put("note", "Montag")))
    .toString()

  @Test
  fun savesACopyAndLoadsItBack() {
    assertTrue(StickerProjectStore.save(context, "pack1", "s1.webp", draft(Uri.fromFile(source).toString())))
    source.delete()
    val loaded = JSONObject(StickerProjectStore.load(context, "pack1", "s1.webp")!!)
    val copy = File(Uri.parse(loaded.getJSONObject("original").getString("uri")).path!!)
    assertTrue(copy.isFile)
    assertEquals(3L, copy.length())
    assertEquals("content://media/external/images/1", loaded.getString("galleryUri"))
    assertEquals("Montag", loaded.getJSONObject("settings").getJSONObject("style").getString("note"))
  }

  @Test
  fun soundSourceIsKeptWithEditableProject() {
    val audio = File(context.cacheDir, "recording.m4a").apply { writeBytes(byteArrayOf(5, 6, 7)) }
    val json = JSONObject(draft(Uri.fromFile(source).toString())).put(
      "sound",
      JSONObject().put("source", "recording").put("uri", Uri.fromFile(audio).toString()).put("volume", 80)
    )
    assertTrue(StickerProjectStore.save(context, "pack1", "s1.webp", json.toString()))
    audio.delete()
    val sound = JSONObject(StickerProjectStore.load(context, "pack1", "s1.webp")!!).getJSONObject("sound")
    assertEquals("recording", sound.getString("source"))
    assertEquals(80, sound.getInt("volume"))
    assertTrue(File(Uri.parse(sound.getString("uri")).path!!).readBytes().contentEquals(byteArrayOf(5, 6, 7)))
  }

  @Test
  fun noProjectForOlderStickers() {
    assertNull(StickerProjectStore.load(context, "pack1", "s1.webp"))
  }

  @Test
  @GraphicsMode(GraphicsMode.Mode.NATIVE)
  fun copyingToAnotherPackKeepsAnIndependentEditableProject() {
    val bitmap = Bitmap.createBitmap(2, 2, Bitmap.Config.ARGB_8888)
    val png = ByteArrayOutputStream().also { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }.toByteArray()
    val original = StickerPackStore.addEncodedSticker(context, png, bitmap, false, emptyList())
    val target = StickerPackStore.createCustomPack(context, "Kopie", false).identifier
    bitmap.recycle()
    val packId = original.pack.identifier
    val sticker = original.entry.fileName
    assertTrue(StickerProjectStore.save(context, packId, sticker, draft(Uri.fromFile(source).toString())))

    assertEquals(target, StickerShare.copyToPack(context, packId, sticker, target))
    val copied = StickerPackStore.getPackById(context, target)!!.stickers.single { !it.isPlaceholder }
    val project = JSONObject(StickerProjectStore.load(context, target, copied.fileName)!!)
    val copiedMedia = File(Uri.parse(project.getJSONObject("original").getString("uri")).path!!)
    assertTrue(copiedMedia.absolutePath.contains(target))

    source.writeBytes(byteArrayOf(8))
    assertTrue(StickerProjectStore.save(context, packId, sticker, draft(Uri.fromFile(source).toString())))
    assertTrue(copiedMedia.readBytes().contentEquals(byteArrayOf(1, 2, 3)))
  }

  @Test
  fun missingMediaKeepsNoProject() {
    assertFalse(StickerProjectStore.save(context, "pack1", "s1.webp", draft("file:///nowhere/gone.jpg")))
    assertNull(StickerProjectStore.load(context, "pack1", "s1.webp"))
  }

  @Test
  @GraphicsMode(GraphicsMode.Mode.NATIVE)
  fun exportKeepsProjectAfterAndroidEvictsWorkingMedia() {
    val bitmap = Bitmap.createBitmap(2, 2, Bitmap.Config.ARGB_8888)
    source.outputStream().use { assertTrue(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)) }
    bitmap.recycle()
    val original = source.readBytes()
    val sourceUri = Uri.fromFile(source)
    val session = "storage-retry"
    val json = JSONObject(draft(sourceUri.toString())).put("id", session).toString()
    EditorDraftStore.save(context, json)
    assertTrue(source.delete())
    val options = JavaOnlyMap().apply {
      putString("kind", "static")
      putString("uri", sourceUri.toString())
      putString("editorDraftId", session)
      putDouble("cropX", 0.0)
      putDouble("cropY", 0.0)
      putDouble("cropWidth", 1.0)
      putDouble("cropHeight", 1.0)
      putDouble("cornerRadiusRatio", 0.0)
      putString("borderStyle", "none")
      putInt("borderWidthPx", 0)
    }
    val sticker = StickerCalls.encodeSticker(context, options) { _, _, _, _ -> }
    sticker.previewBitmap.recycle()
    assertTrue(sticker.bytes.isNotEmpty())
    checkNotNull(StickerProjectStore.stageForExport(context, "pack1", "s1.webp", json, session))
    EditorDraftStore.discard(context, session)

    val project = JSONObject(StickerProjectStore.load(context, "pack1", "s1.webp")!!)
    val media = File(Uri.parse(project.getJSONObject("original").getString("uri")).path!!)
    assertTrue(media.readBytes().contentEquals(original))
  }

  @Test
  fun deletedStickerLosesItsProject() {
    StickerProjectStore.save(context, "pack1", "s1.webp", draft(Uri.fromFile(source).toString()))
    File(File(StickerPackStore.rootDir(context), "pack1"), "s1.webp").delete()
    StickerProjectStore.prune(context)
    assertFalse(File(context.filesDir, "sticker-projects/pack1/s1.webp").exists())
  }

  @Test
  fun rejectsUnsafeNames() {
    assertFalse(StickerProjectStore.save(context, "../x", "s1.webp", draft(Uri.fromFile(source).toString())))
  }

  @Test
  fun backupRestoresEditableMediaToRenamedSticker() {
    val archiveSticker = "s1.webp"
    assertTrue(StickerProjectStore.save(context, "pack1", archiveSticker, draft(Uri.fromFile(source).toString())))
    val manifest = PackArchive.Manifest("Eins", false, listOf(PackArchive.Entry(archiveSticker, emptyList())), null)
    val pack = ByteArrayOutputStream().also {
      PackArchive.write(it, manifest) { "RIFF0000WEBP0".toByteArray() }
    }.toByteArray()
    val backup = ByteArrayOutputStream().also { out ->
      PackBackup.write(out, listOf("Eins" to pack), null) { _, write ->
        StickerProjectStore.backupFiles(context, "pack1", archiveSticker) { name, file ->
          write("$archiveSticker/$name", file)
        }
      }
    }.toByteArray()
    source.delete()
    File(context.filesDir, "sticker-projects").deleteRecursively()
    val restored = PackBackup.read(ByteArrayInputStream(backup), File(context.cacheDir, "backup-roundtrip"))
    val folder = restored.projects.getValue(restored.packs.single()).getValue(archiveSticker)
    StickerProjectStore.prepareBackup(folder)
    val stickers = File(context.cacheDir, "pack-roundtrip").apply {
      mkdirs()
      File(this, archiveSticker).writeBytes(restored.packs.single().files.getValue(archiveSticker))
    }
    val packId = StickerPackStore.importPack(context, manifest, stickers)
    val imported = checkNotNull(StickerPackStore.getPackById(context, packId))
    val renamed = imported.stickers.single { !it.isPlaceholder }.fileName
    StickerProjectStore.restoreBackup(context, packId, renamed, folder)
    val loaded = JSONObject(StickerProjectStore.load(context, packId, renamed)!!)
    val uri = loaded.getJSONObject("original").getString("uri")
    assertEquals(uri, loaded.getString("galleryUri"))
    assertTrue(File(Uri.parse(uri).path!!).readBytes().contentEquals(byteArrayOf(1, 2, 3)))
    assertEquals("Montag", loaded.getJSONObject("settings").getJSONObject("style").getString("note"))
    assertFalse(folder.exists())
  }

  @Test
  fun rejectsBackupProjectReferencingExternalFile() {
    val folder = File(context.cacheDir, "external-project").apply { mkdirs() }
    File(folder, "project.json").writeText(draft(Uri.fromFile(source).toString()))
    assertThrows(IOException::class.java) { StickerProjectStore.prepareBackup(folder) }
  }

  @Test
  fun failedProjectUpdateKeepsPreviousProject() {
    assertTrue(StickerProjectStore.save(context, "pack1", "s1.webp", draft(Uri.fromFile(source).toString())))
    val saved = StickerProjectStore.load(context, "pack1", "s1.webp")
    assertFalse(StickerProjectStore.save(context, "pack1", "s1.webp", draft("file:///nowhere/gone.jpg")))
    assertEquals(saved, StickerProjectStore.load(context, "pack1", "s1.webp"))
  }
}
