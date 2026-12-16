package com.frieb.wasticker.bridge

import android.graphics.Bitmap
import android.view.View
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.addEncodedSticker
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Verifies that drag-out stages intact sticker bytes with read-only drag flags. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class StickerDragOutTest {
  @Test
  fun outgoingDragSharesTheOriginalWebPBytes() {
    val context = RuntimeEnvironment.getApplication()
    val preview = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888)
    val bytes = "RIFF0000WEBPANIM".toByteArray()
    try {
      val saved = StickerPackStore.addEncodedSticker(context, bytes, preview, true, emptyList())
      val staged = StickerDragOut.stagedFile(context, saved.pack.identifier, saved.entry.fileName)!!
      assertEquals("image/webp", StickerDragOut.MIME)
      assertArrayEquals(bytes, staged.readBytes())
      assertEquals(View.DRAG_FLAG_GLOBAL or View.DRAG_FLAG_GLOBAL_URI_READ, StickerDragOut.FLAGS)
      assertNull(StickerDragOut.stagedFile(context, saved.pack.identifier, "../secrets.webp"))
    } finally {
      preview.recycle()
    }
  }
}
