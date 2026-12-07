package com.frieb.wasticker.render

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class GifPaletteTest {

  private fun rgb(c: Int) = intArrayOf((c shr 16) and 0xFF, (c shr 8) and 0xFF, c and 0xFF)

  private fun near(expected: Int, actual: Int, tol: Int) {
    val e = rgb(expected)
    val a = rgb(actual)
    for (i in 0..2) {
      assertTrue(
        "${Integer.toHexString(actual)} not near ${Integer.toHexString(expected)}",
        kotlin.math.abs(e[i] - a[i]) <= tol
      )
    }
  }

  @Test
  fun stickerColoursAreInThePalette() {
    // A skin tone and the brand orange: a fixed palette would dither both.
    val skin = 0xFFE0AC8A.toInt()
    val orange = 0xFFFF6117.toInt()
    val frame = IntArray(64) { if (it < 32) skin else orange }
    val p = GifPalette.build(listOf(frame))
    near(0xE0AC8A, p.colors[p.indexOf(skin, 1, 1)], 8)
    near(0xFF6117, p.colors[p.indexOf(orange, 2, 3)], 8)
  }

  @Test
  fun seeThroughAndSoftEdges() {
    assertEquals(GifPalette.TRANSPARENT, GifPalette.build(listOf(IntArray(4))).indexOf(0x20000000, 0, 0))
    // Half-transparent black on white is mid grey, not a hard black step.
    near(0x808080, GifPalette.matte(0x80000000.toInt()), 2)
    assertEquals(-1, GifPalette.matte(0x40FFFFFF))
    assertEquals(0x123456, GifPalette.matte(0xFF123456.toInt()))
  }

  @Test
  fun atMost255ColoursForAGradient() {
    val frame = IntArray(256 * 64) { i ->
      val x = i % 256
      val y = i / 256
      (0xFF shl 24) or (x shl 16) or ((y * 4) shl 8) or (255 - x)
    }
    val p = GifPalette.build(listOf(frame))
    assertTrue(p.colors.size in 200..GifPalette.MAX_COLORS)
    // Every pixel lands on a colour close to its own.
    for (i in frame.indices step 97) {
      val idx = p.indexOf(frame[i], i % 256, i / 256)
      assertTrue(idx < GifPalette.TRANSPARENT)
      near(frame[i] and 0xFFFFFF, p.colors[idx], 24)
    }
  }
}
