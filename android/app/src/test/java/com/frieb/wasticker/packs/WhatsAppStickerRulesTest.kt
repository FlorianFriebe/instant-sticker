package com.frieb.wasticker.packs

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test

class WhatsAppStickerRulesTest {
  private fun riff(
    chunk: String,
    data: ByteArray,
    padTo: Int,
  ): ByteArray {
    val head = "RIFF".toByteArray() + ByteArray(4) + "WEBP".toByteArray() + chunk.toByteArray() + ByteArray(4)
    val body = head + data
    return if (body.size >= padTo) body else body + ByteArray(padTo - body.size)
  }

  private fun le24(v: Int) = byteArrayOf(v.toByte(), (v shr 8).toByte(), (v shr 16).toByte())

  /** Extended WebP header: what the app writes for animated stickers. */
  private fun vp8x(
    w: Int,
    h: Int,
    animated: Boolean,
    size: Int = 64,
  ) = riff("VP8X", byteArrayOf(if (animated) 0x12 else 0x10, 0, 0, 0) + le24(w - 1) + le24(h - 1), size)

  /** Lossless WebP: 14-bit width-1 and height-1 after the 0x2F signature. */
  private fun vp8l(
    w: Int,
    h: Int,
    size: Int = 64,
  ): ByteArray {
    val bits = (w - 1) or ((h - 1) shl 14)
    return riff(
      "VP8L",
      byteArrayOf(0x2F, bits.toByte(), (bits shr 8).toByte(), (bits shr 16).toByte(), (bits shr 24).toByte()),
      size
    )
  }

  /** Lossy WebP: frame tag, start code, 14-bit width and height. */
  private fun vp8(
    w: Int,
    h: Int,
    size: Int = 64,
  ) = riff(
    "VP8 ",
    byteArrayOf(0, 0, 0, 0x9D.toByte(), 0x01, 0x2A, w.toByte(), (w shr 8).toByte(), h.toByte(), (h shr 8).toByte()),
    size,
  )

  private fun png(
    w: Int,
    h: Int,
    size: Int = 64,
  ): ByteArray {
    val be = { v: Int -> byteArrayOf((v shr 24).toByte(), (v shr 16).toByte(), (v shr 8).toByte(), v.toByte()) }
    val head = byteArrayOf(0x89.toByte(), 'P'.code.toByte(), 'N'.code.toByte(), 'G'.code.toByte(), 13, 10, 26, 10) +
      be(13) + "IHDR".toByteArray() + be(w) + be(h)
    return head + ByteArray(maxOf(0, size - head.size))
  }

  @Test
  fun readsAllThreeWebpHeaders() {
    assertEquals(WhatsAppStickerRules.WebpInfo(512, 512, true), WhatsAppStickerRules.webpInfo(vp8x(512, 512, true)))
    assertEquals(WhatsAppStickerRules.WebpInfo(512, 400, false), WhatsAppStickerRules.webpInfo(vp8l(512, 400)))
    assertEquals(WhatsAppStickerRules.WebpInfo(300, 512, false), WhatsAppStickerRules.webpInfo(vp8(300, 512)))
    assertNull(WhatsAppStickerRules.webpInfo("not a webp at all, just some text".toByteArray()))
  }

  @Test
  fun acceptsWhatTheAppExports() {
    assertNull(WhatsAppStickerRules.stickerProblem(vp8l(512, 512, 90 * 1024), false, 1))
    assertNull(WhatsAppStickerRules.stickerProblem(vp8(512, 512, 100 * 1024), false, 1))
    assertNull(WhatsAppStickerRules.stickerProblem(vp8x(512, 512, true, 490 * 1024), true, 1))
  }

  @Test
  fun namesTheStickerAndTheReason() {
    val tooBig = WhatsAppStickerRules.stickerProblem(vp8l(512, 512, 101 * 1024), false, 3)
    assertTrue(tooBig!!.startsWith("Sticker 3 "))
    assertTrue(tooBig.contains("100 KB"))
    assertTrue(WhatsAppStickerRules.stickerProblem(vp8x(512, 512, true, 501 * 1024), true, 1)!!.contains("500 KB"))
    assertTrue(WhatsAppStickerRules.stickerProblem(vp8l(500, 512), false, 2)!!.contains("512×512"))
    assertNotNull(WhatsAppStickerRules.stickerProblem(vp8x(512, 512, true), false, 1))
    assertNotNull(WhatsAppStickerRules.stickerProblem(vp8l(512, 512), true, 1))
    assertNotNull(WhatsAppStickerRules.stickerProblem(ByteArray(40), false, 1))
  }

  @Test
  fun trayMustBeA96PngOfAtMost50Kb() {
    assertTrue(WhatsAppStickerRules.trayFits(png(96, 96)))
    assertFalse(WhatsAppStickerRules.trayFits(png(128, 128)))
    assertFalse(WhatsAppStickerRules.trayFits(png(96, 96, 51 * 1024)))
    assertFalse(WhatsAppStickerRules.trayFits(vp8l(96, 96)))
  }

  @Test
  fun receivedPackKeepsFittingStickersAndDropsAWrongTray() {
    val m = PackArchive.Manifest("X", false, listOf(PackArchive.Entry("a.webp", emptyList())), "tray.png")
    val ok = IncomingPack.forWhatsApp(
      PackArchive.Contents(
        m,
        mapOf(
          "a.webp" to vp8l(512, 512),
          "tray.png" to png(96, 96)
        )
      )
    )
    assertEquals("tray.png", ok.manifest.tray)
    val wrongTray =
      IncomingPack.forWhatsApp(PackArchive.Contents(m, mapOf("a.webp" to vp8l(512, 512), "tray.png" to png(200, 200))))
    assertNull(wrongTray.manifest.tray)
    assertFalse(wrongTray.files.containsKey("tray.png"))
  }

  @Test
  fun receivedPackWithAnOversizedStickerIsRefused() {
    val m = PackArchive.Manifest("X", false, listOf(PackArchive.Entry("a.webp", emptyList())), null)
    try {
      IncomingPack.forWhatsApp(PackArchive.Contents(m, mapOf("a.webp" to vp8l(512, 512, 200 * 1024))))
      fail("pack should be refused")
    } catch (e: PackArchive.InvalidPackException) {
      assertTrue(e.message!!.startsWith("Sticker 1 "))
    }
  }
}
