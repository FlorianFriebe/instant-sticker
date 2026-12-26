/** Exercises atomic snapshots, pinned inputs and editor session cleanup. */
package com.frieb.wasticker.bridge

import android.net.Uri
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import java.io.File
import java.io.IOException

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class EditorDraftStoreTest {
  private val context get() = RuntimeEnvironment.getApplication()

  private fun draft(id: String, uri: String) = JSONObject()
    .put("version", 1)
    .put("id", id)
    .put("original", JSONObject().put("uri", uri))
    .put("galleryUri", uri)
    .put("text", uri)
    .toString()

  private fun source() = File(context.cacheDir, "source.png").apply { writeText("synthetic image") }

  @Test
  fun pinnedSourceSurvivesRemovalOfTemporaryOriginal() {
    val source = source()
    val uri = Uri.fromFile(source).toString()
    EditorDraftStore.save(context, draft("pinned", uri))
    source.delete()
    val restored = JSONObject(checkNotNull(EditorDraftStore.load(context)))
    val pinned = restored.getJSONObject("original").getString("uri")
    assertNotEquals(uri, pinned)
    assertEquals("synthetic image", File(checkNotNull(Uri.parse(pinned).path)).readText())
    assertEquals(uri, restored.getString("galleryUri"))
    assertEquals(uri, restored.getString("text"))
    EditorDraftStore.discard(context, "pinned")
    assertNull(EditorDraftStore.load(context))
    assertFalse(File(checkNotNull(Uri.parse(pinned).path)).exists())
  }

  @Test
  fun failedWriteLeavesLastGoodSnapshot() {
    val uri = Uri.fromFile(source()).toString()
    EditorDraftStore.save(context, draft("good", uri))
    val before = EditorDraftStore.load(context)
    val missing = Uri.fromFile(File(context.cacheDir, "missing.png"))
    assertThrows(IOException::class.java) {
      EditorDraftStore.save(context, draft("good", missing.toString()))
    }
    assertEquals(before, EditorDraftStore.load(context))
  }

  @Test
  fun retiredSessionCannotBeRecreatedByQueuedWritesOrClearItsSuccessor() {
    val uri = Uri.fromFile(source()).toString()
    EditorDraftStore.save(context, draft("retired", uri))
    EditorDraftStore.retire(context, "retired")
    EditorDraftStore.save(context, draft("retired", uri))
    assertNull(EditorDraftStore.load(context))
    EditorDraftStore.save(context, draft("successor", uri))
    EditorDraftStore.discard(context, "retired")
    assertEquals("successor", JSONObject(checkNotNull(EditorDraftStore.load(context))).getString("id"))
  }

  @Test
  fun recoveredMediaStaysWhileTheSameEditorGoesOnUnderANewId() {
    EditorDraftStore.save(context, draft("first", Uri.fromFile(source()).toString()))
    val shown = JSONObject(checkNotNull(EditorDraftStore.load(context))).getJSONObject("original").getString("uri")
    EditorDraftStore.retire(context, "first")
    EditorDraftStore.save(context, draft("first-1", shown))
    assertTrue(File(checkNotNull(Uri.parse(shown).path)).isFile)
    assertEquals("first-1", JSONObject(checkNotNull(EditorDraftStore.load(context))).getString("id"))
  }
}
