package com.frieb.wasticker.render

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder

class WebpAnimMuxerTest {

  private fun buildSyntheticSingleWebp(vp8Payload: ByteArray, alphPayload: ByteArray? = null): ByteArray {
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

    val chunkBytes = chunks.toByteArray()
    val out = ByteArrayOutputStream()
    out.write("RIFF".toByteArray(Charsets.US_ASCII))
    out.write(le32(4 + chunkBytes.size))
    out.write("WEBP".toByteArray(Charsets.US_ASCII))
    out.write(chunkBytes)
    return out.toByteArray()
  }

  private fun le32(v: Int): ByteArray =
    ByteBuffer.allocate(4).order(ByteOrder.LITTLE_ENDIAN).putInt(v).array()

  @Test
  fun muxAnimatedWebpProducesValidRfc9649Container() {
    // Include odd-length payloads (5 bytes and 7 bytes) to verify RIFF even-byte padding!
    val single1 = buildSyntheticSingleWebp(
      vp8Payload = byteArrayOf(1, 2, 3, 4, 5),
      alphPayload = byteArrayOf(9, 8, 7)
    )
    val single2 = buildSyntheticSingleWebp(
      vp8Payload = byteArrayOf(10, 20, 30, 40, 50, 60, 70),
      alphPayload = null
    )

    assertFalse(WebpAnimMuxer.isAnimatedWebp(single1))

    val f1 = WebpAnimMuxer.extractFrameSubChunks(single1, 80)
    val f2 = WebpAnimMuxer.extractFrameSubChunks(single2, 120)

    assertTrue(f1.hasAlpha)
    assertFalse(f2.hasAlpha)
    assertEquals(0, f1.subChunks.size % 2)
    assertEquals(0, f2.subChunks.size % 2)

    val animated = WebpAnimMuxer.muxAnimatedWebp(listOf(f1, f2), 512, 512, 0)
    assertTrue(WebpAnimMuxer.isWebp(animated))
    assertTrue(WebpAnimMuxer.isAnimatedWebp(animated))

    // Verify RIFF size matches exact file length - 8
    val riffSize = ByteBuffer.wrap(animated, 4, 4).order(ByteOrder.LITTLE_ENDIAN).int
    assertEquals(animated.size - 8, riffSize)

    // Verify chunk order: VP8X -> ANIM -> ANMF -> ANMF
    val seenChunks = mutableListOf<String>()
    var offset = 12
    while (offset + 8 <= animated.size) {
      val fourCC = String(animated, offset, 4, Charsets.US_ASCII)
      val size = ByteBuffer.wrap(animated, offset + 4, 4).order(ByteOrder.LITTLE_ENDIAN).int
      seenChunks.add(fourCC)
      if (fourCC == "VP8X") {
        assertEquals(10, size)
        val flags = ByteBuffer.wrap(animated, offset + 8, 4).order(ByteOrder.LITTLE_ENDIAN).int
        // ANIMATION_FLAG (0x02) | ALPHA_FLAG (0x10) = 0x12
        assertEquals(0x12, flags)
        val cwMinus1 = (animated[offset + 12].toInt() and 0xFF) or
          ((animated[offset + 13].toInt() and 0xFF) shl 8) or
          ((animated[offset + 14].toInt() and 0xFF) shl 16)
        val chMinus1 = (animated[offset + 15].toInt() and 0xFF) or
          ((animated[offset + 16].toInt() and 0xFF) shl 8) or
          ((animated[offset + 17].toInt() and 0xFF) shl 16)
        assertEquals(511, cwMinus1)
        assertEquals(511, chMinus1)
      }
      offset += 8 + size + (size and 1)
    }
    assertEquals(offset, animated.size)
    assertEquals(listOf("VP8X", "ANIM", "ANMF", "ANMF"), seenChunks)
  }
}
