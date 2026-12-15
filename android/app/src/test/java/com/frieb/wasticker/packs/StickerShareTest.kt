/** Verifies single-sticker formats and cleanup of a partially exported batch. */
package com.frieb.wasticker.packs

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import com.frieb.wasticker.render.WebpStickerEngine
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class StickerShareTest {
  @Test
  fun exportsWebpPngAndGifAndKeepsPreviousShareOnBatchFailure() {
    val context = RuntimeEnvironment.getApplication()
    val bitmap = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.MAGENTA) }
    val webp = WebpStickerEngine.compressSingleWebp(bitmap, 80)
    bitmap.recycle()
    val original = File(StickerPackStore.packDir(context, "pack_id"), "test.webp").apply { writeBytes(webp) }

    fun export(format: StickerShare.Format) =
      StickerShare.exportAll(context, "pack_id", listOf(original.name), format).single()

    val sticker = export(StickerShare.Format.STICKER)
    assertArrayEquals(webp, sticker.readBytes())
    val image = BitmapFactory.decodeFile(export(StickerShare.Format.IMAGE).path)
    try {
      assertEquals(512, image.width)
      assertEquals(512, image.height)
    } finally {
      image.recycle()
    }
    val gif = export(StickerShare.Format.GIF)
    assertEquals("GIF89a", gif.inputStream().use { String(it.readNBytes(6), Charsets.US_ASCII) })
    val before = File(context.cacheDir, "share").list()!!.toSet()

    assertThrows(IllegalArgumentException::class.java) {
      StickerShare.exportAll(context, "pack_id", listOf(original.name, "missing.webp"), StickerShare.Format.STICKER)
    }
    assertEquals(before, File(context.cacheDir, "share").list()!!.toSet())
    assertArrayEquals(webp, sticker.readBytes())
  }
}
