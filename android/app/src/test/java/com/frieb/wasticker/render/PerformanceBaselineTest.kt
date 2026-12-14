/** Measures WebP export and cache cleanup on reproducible local fixtures. */
package com.frieb.wasticker.render

import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import com.frieb.wasticker.system.CacheJanitor
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class PerformanceBaselineTest {
  @get:Rule
  val temp = TemporaryFolder()

  @Test
  fun staticExport() {
    val context = RuntimeEnvironment.getApplication()
    val file = temp.newFile("gradient.png")
    val pixels = IntArray(1024 * 768) { i ->
      android.graphics.Color.rgb(i % 1024 / 4, i / 1024 / 3, 128)
    }
    val bitmap = Bitmap.createBitmap(pixels, 1024, 768, Bitmap.Config.ARGB_8888)
    file.outputStream().use { assertTrue(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)) }
    bitmap.recycle()
    val uri = Uri.fromFile(file)
    val spec = WebpStickerEngine.CropStyleSpec(0f, 0f, 1f, 1f, 0f, "none", 0)
    repeat(6) { run ->
      val start = System.nanoTime()
      val output = WebpStickerEngine.createStaticSticker(context, uri, spec)
      val elapsed = System.nanoTime() - start
      assertTrue(output.bytes.size in 1..98 * 1024)
      assertEquals(512, output.previewBitmap.width)
      output.previewBitmap.recycle()
      println("SP06 export run=$run ns=$elapsed bytes=${output.bytes.size}")
    }
  }

  @Test
  fun animatedExport() {
    val context = RuntimeEnvironment.getApplication()
    val file = temp.newFile("gradient.gif")
    val frames = List(12) { frame ->
      IntArray(128 * 128) { i -> Color.rgb(i % 128 * 2, i / 128 * 2, frame * 20) }
    }
    file.writeBytes(GifEncoder.encode(128, 128, frames, List(frames.size) { 100 }))
    val uri = Uri.fromFile(file)
    val spec = WebpStickerEngine.CropStyleSpec(0f, 0f, 1f, 1f, 0f, "none", 0)
    repeat(6) { run ->
      val start = System.nanoTime()
      val output = WebpStickerEngine.createAnimatedSticker(context, uri, "gif", spec, 0, 1200)
      val elapsed = System.nanoTime() - start
      assertTrue(WebpAnimMuxer.isAnimatedWebp(output.bytes))
      assertTrue(output.frameCount in 2..frames.size)
      assertTrue(output.bytes.size <= 500 * 1024)
      assertEquals(512, output.previewBitmap.width)
      output.previewBitmap.recycle()
      println("Wave01 GIF run=$run ns=$elapsed bytes=${output.bytes.size} frames=${output.frameCount}")
    }
  }

  @Test
  fun cacheSweep() {
    val now = 1700000000000L
    repeat(6) { run ->
      val root = temp.newFolder()
      val folder = File(root, "stills")
      assertTrue(folder.mkdir())
      repeat(100) { index ->
        val file = File(folder, "$index.bin")
        file.writeBytes(ByteArray(1024))
        assertTrue(file.setLastModified(if (index < 50) now - 2 * CacheJanitor.SCRATCH_MAX_AGE_MS else now))
      }
      val start = System.nanoTime()
      val removed = CacheJanitor.sweep(root, now)
      val elapsed = System.nanoTime() - start
      assertEquals(50, removed)
      assertEquals(50, folder.listFiles()?.size)
      println("SP06 cache run=$run ns=$elapsed removed=$removed")
    }
  }
}
