package com.frieb.wasticker.bridge

import android.content.Context
import android.net.Uri
import com.frieb.wasticker.packs.StickerPackStore
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import java.io.File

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
  fun noProjectForOlderStickers() {
    assertNull(StickerProjectStore.load(context, "pack1", "s1.webp"))
  }

  @Test
  fun missingMediaKeepsNoProject() {
    assertFalse(StickerProjectStore.save(context, "pack1", "s1.webp", draft("file:///nowhere/gone.jpg")))
    assertNull(StickerProjectStore.load(context, "pack1", "s1.webp"))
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
}
