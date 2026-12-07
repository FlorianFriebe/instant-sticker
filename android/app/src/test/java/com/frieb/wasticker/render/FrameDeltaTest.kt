package com.frieb.wasticker.render

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Test

class FrameDeltaTest {

  private val grey = 0xFF808080.toInt()

  @Test
  fun firstFrameIsWhole() {
    val box = FrameDelta.changedBox(null, IntArray(16) { grey }, 4, 4)
    assertEquals(FrameDelta.Box(0, 0, 4, 4), box)
  }

  @Test
  fun onlyTheChangedRectangleWithEvenCorner() {
    val shown = IntArray(64) { grey }
    val cur = shown.copyOf()
    cur[3 * 8 + 5] = 0xFFFF0000.toInt() // x 5, y 3
    cur[4 * 8 + 6] = 0xFF00FF00.toInt() // x 6, y 4
    val box = FrameDelta.changedBox(shown, cur, 8, 8)
    assertEquals(FrameDelta.Box(4, 2, 3, 3), box)
  }

  @Test
  fun smallNoiseCountsAsUnchanged() {
    val shown = IntArray(16) { grey }
    val cur = IntArray(16) { 0xFF848480.toInt() }
    assertEquals(FrameDelta.Box(0, 0, 2, 2), FrameDelta.changedBox(shown, cur, 4, 4))
  }

  @Test
  fun applyCopiesTheBoxOnly() {
    val shown = IntArray(16)
    val cur = IntArray(16) { it }
    FrameDelta.apply(shown, cur, 4, FrameDelta.Box(2, 2, 2, 2))
    val expected = IntArray(16)
    for (i in intArrayOf(10, 11, 14, 15)) expected[i] = i
    assertArrayEquals(expected, shown)
  }
}
