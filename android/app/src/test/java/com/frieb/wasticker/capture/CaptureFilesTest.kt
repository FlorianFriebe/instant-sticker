package com.frieb.wasticker.capture

import android.content.Context
import android.net.Uri
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import java.io.File

/** Shared pictures under "Aufnahmen" stay until their sticker is saved or they are removed. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class CaptureFilesTest {
  private lateinit var context: Context
  private val threeDays = 3L * CaptureFiles.FINISHED_MAX_AGE_MS

  @Before
  fun setUp() {
    context = RuntimeEnvironment.getApplication()
    CaptureFiles.dir(context).deleteRecursively()
    OverlayPrefs.clearInbox(context)
  }

  private fun shared(name: String) = File(context.cacheDir, "shared_inputs").apply { mkdirs() }.let { dir ->
    File(dir, name).apply { writeBytes(byteArrayOf(1, 2, 3)) }
  }

  private fun sweep(now: Long) =
    CaptureFiles.sweep(CaptureFiles.dir(context), OverlayPrefs.getInbox(context).map { it.uriString }.toSet(), now)

  @Test
  fun keptPictureLeavesTheCacheAndSurvivesDays() {
    val file = shared("in_1.png")
    val kept = OverlayPrefs.keepInInbox(context, Uri.fromFile(file), "image/png")
    assertFalse(file.exists())
    assertEquals(listOf(kept), OverlayPrefs.getInbox(context).map { it.uriString })
    assertEquals(0, sweep(System.currentTimeMillis() + threeDays))
    assertTrue(File(Uri.parse(kept).path!!).isFile)
  }

  @Test
  fun finishedCaptureLeavesTheListFirstAndItsFileLater() {
    val kept = OverlayPrefs.keepInInbox(context, Uri.fromFile(shared("in_2.png")), "image/png")
    OverlayPrefs.finishInInbox(context, kept)
    val file = File(Uri.parse(kept).path!!)
    assertTrue(OverlayPrefs.getInbox(context).isEmpty())
    assertEquals(0, sweep(System.currentTimeMillis()))
    assertTrue(file.isFile)
    assertEquals(1, sweep(System.currentTimeMillis() + threeDays))
    assertFalse(file.exists())
  }

  @Test
  fun magnetCaptureKeepsItsPlaceAndOrigin() {
    OverlayPrefs.addToInbox(context, "content://media/1", "video/mp4", fromMagnet = true)
    OverlayPrefs.addToInbox(context, "content://media/2", "image/png", fromMagnet = true)
    OverlayPrefs.keepInInbox(context, Uri.parse("content://media/1"), "video/mp4")
    val inbox = OverlayPrefs.getInbox(context)
    assertEquals(listOf("content://media/2", "content://media/1"), inbox.map { it.uriString })
    assertTrue(inbox.all { it.fromMagnet })
    OverlayPrefs.finishInInbox(context, "content://media/2")
    assertEquals(listOf("content://media/1"), OverlayPrefs.getInbox(context).map { it.uriString })
  }
}
