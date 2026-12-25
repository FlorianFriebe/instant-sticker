package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Test

class FrameGridTest {

  private val whole = FrameGrid.Crop(0f, 0f, 1f, 1f)
  private fun red(argb: Int) = (argb shr 16) and 0xFF
  private val last = FrameGrid.SIZE - 1

  @Test
  fun averagesEachCell() {
    // Black and white columns in turn: every cell of three columns sees both.
    val grid = FrameGrid.cells(48, 48, 0, whole) { x, _ -> if (x % 3 == 0) 0xFFFFFF else 0 }
    assertEquals(setOf(85), grid.map(::red).toSet())
  }

  @Test
  fun readsOnlyTheCrop() {
    val right = FrameGrid.Crop(0.5f, 0f, 0.5f, 1f)
    val grid = FrameGrid.cells(100, 100, 0, right) { x, _ -> if (x >= 50) 0xFF0000 else 0 }
    assertEquals(setOf(255), grid.map(::red).toSet())
  }

  /** The stored corner that is shown at the top left, for every rotation. */
  @Test
  fun turnsLikeTheVideoPlays() {
    val stored = { x: Int, y: Int -> ((x / 50) + 2 * (y / 50) + 1) shl 16 }
    val topLeft = { rotation: Int -> red(FrameGrid.cells(100, 100, rotation, whole, stored)[0]) }
    assertEquals(1, topLeft(0))
    assertEquals(3, topLeft(90))
    assertEquals(4, topLeft(180))
    assertEquals(2, topLeft(270))
    val topRight = red(FrameGrid.cells(100, 100, 90, whole, stored)[last])
    assertEquals(1, topRight)
  }
}
