package com.frieb.wasticker.bridge

import android.content.Intent
import android.net.Uri
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class MediaDropTargetIntentTest {
  private fun uri(n: Int) = Uri.parse("content://gallery/media/$n")

  @Test
  fun nothingDroppedOpensNothing() {
    assertNull(MediaDropTarget.intentFor(emptyList(), "image/png"))
  }

  @Test
  fun oneFileOpensLikeASingleShare() {
    val intent = MediaDropTarget.intentFor(listOf(uri(1)), "image/png")!!
    assertEquals(Intent.ACTION_SEND, intent.action)
    assertEquals("image/png", intent.type)
    @Suppress("DEPRECATION")
    assertEquals(uri(1), intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM))
  }

  @Test
  fun severalFilesKeepTheirOrderLikeASharedBatch() {
    val intent = MediaDropTarget.intentFor(listOf(uri(1), uri(2), uri(3)), "video/mp4")!!
    assertEquals(Intent.ACTION_SEND_MULTIPLE, intent.action)
    @Suppress("DEPRECATION")
    assertEquals(listOf(uri(1), uri(2), uri(3)), intent.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM))
  }
}
