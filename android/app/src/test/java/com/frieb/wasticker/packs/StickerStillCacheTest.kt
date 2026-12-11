package com.frieb.wasticker.packs

import com.frieb.wasticker.render.WebpAnimMuxer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.ByteArrayOutputStream
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder

class StickerStillCacheTest {

  @get:Rule
  val tmp = TemporaryFolder()

  private fun le32(v: Int): ByteArray =
    ByteBuffer.allocate(4).order(ByteOrder.LITTLE_ENDIAN).putInt(v).array()

  private fun syntheticSingleWebp(vp8Payload: ByteArray, alphPayload: ByteArray? = null): ByteArray {
    val chunks = ByteArrayOutputStream()
    if (alphPayload != null) {
      chunks.write("ALPH".toByteArray(Charsets.US_ASCII))
      chunks.write(le32(alphPayload.size))
      chunks.write(alphPayload)
      if ((alphPayload.size and 1) == 1) chunks.write(0)
    }
    chunks.write("VP8 ".toByteArray(Charsets.US_ASCII))
    chunks.write(le32(vp8Payload.size))
    chunks.write(vp8Payload)
    if ((vp8Payload.size and 1) == 1) chunks.write(0)
    val body = chunks.toByteArray()
    return ByteArrayOutputStream().apply {
      write("RIFF".toByteArray(Charsets.US_ASCII))
      write(le32(4 + body.size))
      write("WEBP".toByteArray(Charsets.US_ASCII))
      write(body)
    }.toByteArray()
  }

  private fun syntheticAnimatedWebp(withAlpha: Boolean): ByteArray {
    val f1 = WebpAnimMuxer.extractFrameSubChunks(
      syntheticSingleWebp(byteArrayOf(1, 2, 3, 4, 5), if (withAlpha) byteArrayOf(9, 8, 7) else null),
      80
    )
    val f2 = WebpAnimMuxer.extractFrameSubChunks(
      syntheticSingleWebp(byteArrayOf(10, 20, 30, 40), null),
      80
    )
    return WebpAnimMuxer.muxAnimatedWebp(listOf(f1, f2), 512, 512, 0)
  }

  @Test
  fun extractsStaticFirstFrameWithAndWithoutAlpha() {
    for (withAlpha in listOf(true, false)) {
      val anim = syntheticAnimatedWebp(withAlpha)
      assertTrue(WebpAnimMuxer.isAnimatedWebp(anim))
      val still = WebpAnimMuxer.extractFirstFrameWebp(anim)
      assertNotNull(still)
      assertTrue(WebpAnimMuxer.isWebp(still!!))
      assertFalse(WebpAnimMuxer.isAnimatedWebp(still))
      val riffSize = ByteBuffer.wrap(still, 4, 4).order(ByteOrder.LITTLE_ENDIAN).int
      assertEquals(still.size - 8, riffSize)
    }
  }

  @Test
  fun cachesStillAndRegeneratesWhenStickerChanges() {
    val cacheDir = tmp.newFolder("cache")
    val packDir = tmp.newFolder("pack")
    val stickerFile = File(packDir, "st_1.webp").apply {
      writeBytes(syntheticAnimatedWebp(true))
      setLastModified(10_000L)
    }

    val first = StickerStillCache.ensureStill(cacheDir, "pack_gif_1", stickerFile)
    assertNotNull(first)
    assertTrue(first!!.isFile)
    assertFalse(WebpAnimMuxer.isAnimatedWebp(first.readBytes()))

    // Reuses cached file when timestamp matches
    val cachedSize = first.length()
    val second = StickerStillCache.ensureStill(cacheDir, "pack_gif_1", stickerFile)
    assertEquals(first.absolutePath, second?.absolutePath)
    assertEquals(cachedSize, second?.length())

    // Regenerates when source sticker is replaced with a newer version
    stickerFile.writeBytes(syntheticAnimatedWebp(false))
    stickerFile.setLastModified(20_000L)
    val updated = StickerStillCache.ensureStill(cacheDir, "pack_gif_1", stickerFile)
    assertNotNull(updated)
    assertEquals(20_000L, updated!!.lastModified())
    assertFalse(WebpAnimMuxer.isAnimatedWebp(updated.readBytes()))
  }

  @Test
  fun returnsNullForStaticOrMissingSticker() {
    val cacheDir = tmp.newFolder("cache2")
    val packDir = tmp.newFolder("pack2")
    val staticFile = File(packDir, "st_static.webp").apply {
      writeBytes(syntheticSingleWebp(byteArrayOf(1, 2, 3, 4)))
    }
    assertNull(StickerStillCache.ensureStill(cacheDir, "pack_img_1", staticFile))
    assertNull(StickerStillCache.ensureStill(cacheDir, "pack_img_1", File(packDir, "missing.webp")))
  }
}
