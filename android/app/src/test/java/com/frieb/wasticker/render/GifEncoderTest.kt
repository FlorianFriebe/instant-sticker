package com.frieb.wasticker.render

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Test
import kotlin.random.Random

class GifEncoderTest {

  /** Reference GIF LZW decoder (8-bit, LSB first). */
  private fun lzwDecode(data: ByteArray): ByteArray {
    val out = java.io.ByteArrayOutputStream()
    var bitPos = 0
    fun read(size: Int): Int {
      var v = 0
      for (i in 0 until size) {
        val byte = data[(bitPos + i) / 8].toInt() and 0xFF
        if ((byte shr ((bitPos + i) % 8)) and 1 == 1) v = v or (1 shl i)
      }
      bitPos += size
      return v
    }
    var size = 9
    val table = ArrayList<ByteArray>()
    fun reset() {
      table.clear()
      for (i in 0 until 256) table.add(byteArrayOf(i.toByte()))
      table.add(ByteArray(0))
      table.add(ByteArray(0))
      size = 9
    }
    reset()
    var prev: ByteArray? = null
    while (true) {
      val code = read(size)
      if (code == 256) {
        reset()
        prev = null
        continue
      }
      if (code == 257) break
      val entry = when {
        code < table.size -> table[code]
        prev != null -> prev + prev[0]
        else -> error("bad code")
      }
      out.write(entry)
      if (prev != null && table.size < 4096) {
        table.add(prev + entry[0])
        if (table.size == (1 shl size) && size < 12) size++
      }
      prev = entry
    }
    return out.toByteArray()
  }

  @Test
  fun lzwRoundTripsShortAndRepetitiveData() {
    val inputs = listOf(
      ByteArray(0),
      byteArrayOf(5),
      ByteArray(1000) { 7 },
      ByteArray(5000) { (it % 3).toByte() }
    )
    for (input in inputs) assertArrayEquals(input, lzwDecode(GifEncoder.lzw(input)))
  }

  @Test
  fun lzwRoundTripsDataThatFillsTheTable() {
    val rnd = Random(42)
    val input = ByteArray(60_000) { rnd.nextInt(0, 253).toByte() }
    assertArrayEquals(input, lzwDecode(GifEncoder.lzw(input)))
  }

  @Test
  fun transparentAndOpaquePixelsMapToPalette() {
    assertEquals(GifEncoder.TRANSPARENT, GifEncoder.indexOf(0x00FFFFFF, 0, 0))
    assertEquals(251, GifEncoder.indexOf(0xFFFFFFFF.toInt(), 0, 0))
    assertEquals(0, GifEncoder.indexOf(0xFF000000.toInt(), 0, 0))
    assertEquals(0xFFFFFF, GifEncoder.paletteColor(251))
  }

  @Test
  fun encodeWritesHeaderFramesAndTrailer() {
    val frame = IntArray(4) { 0xFFFF0000.toInt() }
    val gif = GifEncoder.encode(2, 2, listOf(frame, frame), listOf(100, 100))
    assertEquals("GIF89a", String(gif.copyOfRange(0, 6), Charsets.US_ASCII))
    assertEquals(2, gif[6].toInt())
    assertEquals(0x3B, gif.last().toInt())
    val imageDescriptors = gif.indices.count { i ->
      gif[i] == 0x2C.toByte() && i > 0 && gif[i - 1] == 0.toByte() && i + 9 < gif.size
    }
    assertEquals(true, imageDescriptors >= 2)
  }
}
