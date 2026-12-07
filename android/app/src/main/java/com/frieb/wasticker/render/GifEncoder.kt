package com.frieb.wasticker.render

import java.io.ByteArrayOutputStream

/**
 * Minimal animated GIF89a encoder for sharing stickers as "GIF".
 * Pure Kotlin (no Android types) so it is covered by JUnit.
 *
 * Colours are mapped to a fixed 6×7×6 palette with 4×4 ordered dithering;
 * pixels with alpha < 128 become transparent (palette index [TRANSPARENT]).
 */
object GifEncoder {

  const val TRANSPARENT = 252
  private const val PALETTE_SIZE = 256
  private val BAYER = intArrayOf(0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5)

  /** RGB of palette entry [i] as 0xRRGGBB; entries ≥ 252 are black. */
  fun paletteColor(i: Int): Int {
    if (i < 0 || i >= TRANSPARENT) return 0
    val r = i / 42
    val g = (i / 6) % 7
    val b = i % 6
    return ((r * 255 / 5) shl 16) or ((g * 255 / 6) shl 8) or (b * 255 / 5)
  }

  /** Palette index for one ARGB pixel at (x, y). */
  fun indexOf(argb: Int, x: Int, y: Int): Int {
    if ((argb ushr 24) < 128) return TRANSPARENT
    // Dither offset in [-0.5, 0.5) of one palette step.
    val d = (BAYER[(y and 3) * 4 + (x and 3)] - 7.5f) / 16f
    fun level(c: Int, steps: Int): Int =
      (c * steps / 255f + d + 0.5f).toInt().coerceIn(0, steps)
    val r = level((argb shr 16) and 0xFF, 5)
    val g = level((argb shr 8) and 0xFF, 6)
    val b = level(argb and 0xFF, 5)
    return r * 42 + g * 6 + b
  }

  /**
   * Encodes [frames] (ARGB, [width]×[height] each) with per-frame [delaysMs].
   * Loops forever.
   */
  fun encode(width: Int, height: Int, frames: List<IntArray>, delaysMs: List<Int>): ByteArray {
    require(width in 1..65535 && height in 1..65535) { "bad size" }
    require(frames.isNotEmpty() && frames.size == delaysMs.size) { "frames/delays mismatch" }
    val out = ByteArrayOutputStream()
    out.write("GIF89a".toByteArray(Charsets.US_ASCII))
    writeShort(out, width)
    writeShort(out, height)
    out.write(0xF7) // global colour table, 8 bits, 256 entries
    out.write(0) // background index
    out.write(0) // aspect
    for (i in 0 until PALETTE_SIZE) {
      val c = paletteColor(i)
      out.write((c shr 16) and 0xFF)
      out.write((c shr 8) and 0xFF)
      out.write(c and 0xFF)
    }
    // NETSCAPE2.0: loop forever
    out.write(byteArrayOf(0x21, 0xFF.toByte(), 0x0B))
    out.write("NETSCAPE2.0".toByteArray(Charsets.US_ASCII))
    out.write(byteArrayOf(0x03, 0x01, 0x00, 0x00, 0x00))

    val indices = ByteArray(width * height)
    for ((n, frame) in frames.withIndex()) {
      require(frame.size >= width * height) { "frame $n too small" }
      // Graphic control: restore to background, transparent colour set.
      out.write(byteArrayOf(0x21, 0xF9.toByte(), 0x04, ((2 shl 2) or 1).toByte()))
      writeShort(out, (delaysMs[n] / 10).coerceIn(2, 65535))
      out.write(TRANSPARENT)
      out.write(0)
      // Image descriptor, full frame, no local table.
      out.write(0x2C)
      writeShort(out, 0)
      writeShort(out, 0)
      writeShort(out, width)
      writeShort(out, height)
      out.write(0)
      for (y in 0 until height) {
        val row = y * width
        for (x in 0 until width) indices[row + x] = indexOf(frame[row + x], x, y).toByte()
      }
      out.write(8) // LZW minimum code size
      writeSubBlocks(out, lzw(indices))
    }
    out.write(0x3B)
    return out.toByteArray()
  }

  /** GIF-flavoured LZW of 8-bit [data], packed LSB first. */
  fun lzw(data: ByteArray): ByteArray {
    val clear = 256
    val eoi = 257
    val bits = BitWriter()
    val dict = HashMap<Int, Int>(8192)
    var codeSize = 9
    var next = 258
    bits.write(clear, codeSize)
    if (data.isEmpty()) {
      bits.write(eoi, codeSize)
      return bits.toByteArray()
    }
    var prefix = data[0].toInt() and 0xFF
    for (i in 1 until data.size) {
      val k = data[i].toInt() and 0xFF
      val key = (prefix shl 8) or k
      val found = dict[key]
      if (found != null) {
        prefix = found
        continue
      }
      bits.write(prefix, codeSize)
      if (next < 4096) {
        dict[key] = next
        // Decoders widen the code after reading the code that fills the table.
        if (next == (1 shl codeSize) && codeSize < 12) codeSize++
        next++
      } else {
        bits.write(clear, codeSize)
        dict.clear()
        codeSize = 9
        next = 258
      }
      prefix = k
    }
    bits.write(prefix, codeSize)
    bits.write(eoi, codeSize)
    return bits.toByteArray()
  }

  private fun writeSubBlocks(out: ByteArrayOutputStream, data: ByteArray) {
    var i = 0
    while (i < data.size) {
      val n = minOf(255, data.size - i)
      out.write(n)
      out.write(data, i, n)
      i += n
    }
    out.write(0)
  }

  private fun writeShort(out: ByteArrayOutputStream, v: Int) {
    out.write(v and 0xFF)
    out.write((v shr 8) and 0xFF)
  }

  private class BitWriter {
    private val out = ByteArrayOutputStream()
    private var acc = 0
    private var n = 0
    fun write(code: Int, size: Int) {
      acc = acc or (code shl n)
      n += size
      while (n >= 8) {
        out.write(acc and 0xFF)
        acc = acc ushr 8
        n -= 8
      }
    }
    fun toByteArray(): ByteArray {
      if (n > 0) {
        out.write(acc and 0xFF)
        acc = 0
        n = 0
      }
      return out.toByteArray()
    }
  }
}
