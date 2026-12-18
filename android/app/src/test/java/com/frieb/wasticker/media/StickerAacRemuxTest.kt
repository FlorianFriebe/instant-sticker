package com.frieb.wasticker.media

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.nio.ByteBuffer

/** Regression for small Android MP42 containers with an extended mdat and 64-bit chunk offsets. */
class StickerAacRemuxTest {
  private fun int(value: Int): ByteArray = ByteBuffer.allocate(4).putInt(value).array()

  private fun box(type: String, body: ByteArray): ByteArray = int(body.size + 8) + type.toByteArray() + body

  private fun hex(value: String): ByteArray = value.chunked(2).map { it.toInt(16).toByte() }.toByteArray()

  private val payload = byteArrayOf(11, 12, 13, 14, 15, 16)

  fun fixture(withEditList: Boolean = true): ByteArray {
    val ftyp = box("ftyp", "mp42".toByteArray() + int(0) + "isommp42".toByteArray())
    val mdat = int(1) + "mdat".toByteArray() + ByteBuffer.allocate(8).putLong(16L + payload.size).array() + payload
    val prefix = hex("000000000000000100000000000000000001001000000000bb800000")
    val esds = box("esds", hex("000000000319000000041140150003000000bb800000bb8005021188060102"))
    val stsd = box("stsd", int(0) + int(1) + box("mp4a", prefix + esds))
    val co64 = box("co64", int(0) + int(1) + ByteBuffer.allocate(8).putLong(ftyp.size + 16L).array())
    val times = box("stts", int(0) + int(2) + int(1) + int(1024) + int(2) + int(1024))
    val table = box("stbl", stsd + co64 + times)
    val edit = if (withEditList) box("edts", box("elst", int(0))) else byteArrayOf()
    val track = box("trak", edit + box("mdia", box("minf", table)))
    val header = box("mvhd", ByteArray(12) + int(1000) + int(64) + ByteArray(80))
    return ftyp + mdat + box("moov", header + box("udta", byteArrayOf(1, 2)) + track)
  }

  private fun offset(bytes: ByteArray, tag: String): Int =
    bytes.indices.firstOrNull { it + 4 <= bytes.size && String(bytes, it, 4, Charsets.ISO_8859_1) == tag } ?: -1

  @Test
  fun rewritesContainerWithoutChangingAudioBytes() {
    val original = fixture()
    val fixed = checkNotNull(StickerAacRemux.normalize(original))
    assertTrue(StickerAacRemux.isAndroidContainer(original))
    assertFalse(StickerAacRemux.isAndroidContainer(fixed))
    assertEquals("M4A ", String(fixed, 8, 4))
    assertEquals(-1, offset(fixed, "co64"))
    assertEquals(-1, offset(fixed, "edts"))
    assertEquals(-1, offset(fixed, "udta"))
    assertTrue(offset(fixed, "moov") < offset(fixed, "mdat"))
    val chunk = ByteBuffer.wrap(fixed, offset(fixed, "stco") + 12, 4).int
    assertEquals(offset(fixed, "mdat") + 4, chunk)
    assertArrayEquals(payload, fixed.copyOfRange(chunk, chunk + payload.size))
    val times = ByteBuffer.wrap(fixed, offset(fixed, "stts") + 8, 12)
    assertEquals(1, times.int)
    assertEquals(3, times.int)
    assertEquals(1024, times.int)
    assertNotNull(StickerAacRemux.normalize(fixed))
  }

  @Test
  fun truncatedInputIsRejectedWithoutModification() {
    val original = fixture()
    val truncated = original.copyOf(original.size - 1)
    val snapshot = truncated.copyOf()
    assertNull(StickerAacRemux.normalize(truncated))
    assertArrayEquals(snapshot, truncated)
  }
}
