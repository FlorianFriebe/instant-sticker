package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Test

class MaskCleanupTest {
  private val w = 100
  private val h = 100

  private fun picture(inside: (Int, Int) -> Boolean) = IntArray(w * h) { i ->
    if (inside(i % w, i / w)) 0xFF336699.toInt() else 0x336699
  }

  private fun alpha(px: IntArray, x: Int, y: Int) = px[y * w + x] ushr 24

  @Test
  fun dropsSpecksAndKeepsARealSecondSubject() {
    val px = picture { x, y -> x in 10..59 && y in 10..59 || x in 90..92 && y in 90..92 || x in 70..85 && y in 10..30 }
    MaskCleanup.apply(px, w, h)
    assertEquals(255, alpha(px, 30, 30))
    assertEquals("second subject", 255, alpha(px, 75, 20))
    assertEquals("speck", 0, alpha(px, 91, 91))
  }

  @Test
  fun closesAPinHoleWithThePhotoButKeepsARealGap() {
    val px = picture { x, y ->
      x in 5..94 && y in 5..94 && !(x in 20..21 && y in 20..21) && !(x in 50..64 && y in 50..64)
    }
    MaskCleanup.apply(px, w, h)
    assertEquals(0xFF336699.toInt(), px[20 * w + 20])
    assertEquals("gap between arm and body", 0, alpha(px, 57, 57))
  }

  @Test
  fun takesSeparateShapesApartBiggestFirst() {
    val px = picture { x, y -> x in 70..85 && y in 10..30 || x in 10..59 && y in 10..59 || x == 95 && y == 95 }
    val parts = MaskCleanup.apart(px, w, h, most = 5, share = 0.03f)
    assertEquals(2, parts.size)
    assertEquals(listOf(255, 0), listOf(alpha(parts[0], 30, 30), alpha(parts[0], 75, 20)))
    assertEquals(listOf(0, 255), listOf(alpha(parts[1], 30, 30), alpha(parts[1], 75, 20)))
    val one = picture { x, y -> x in 10..59 && y in 10..59 }
    assertEquals("one shape needs no parts", 0, MaskCleanup.apart(one, w, h, most = 5, share = 0.03f).size)
  }

  @Test
  fun leavesAnEmptyMaskAlone() {
    val px = picture { _, _ -> false }
    MaskCleanup.apply(px, w, h)
    assertEquals(0, px.count { (it ushr 24) != 0 })
  }
}
