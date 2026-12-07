package com.frieb.wasticker.system

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertNull
import org.junit.Test

class BackGestureGuardTest {
  @Test
  fun convertsDpToDecorPixels() {
    // 100 dp below a visible frame that starts at 80 px, decor view at the screen top.
    assertArrayEquals(intArrayOf(380, 548), BackGestureGuard.band(100.0, 56.0, 3f, 80, 0))
  }

  @Test
  fun subtractsDecorOffset() {
    assertArrayEquals(intArrayOf(200, 300), BackGestureGuard.band(100.0, 50.0, 2f, 50, 50))
  }

  @Test
  fun capsHeightAt200Dp() {
    assertArrayEquals(intArrayOf(0, 400), BackGestureGuard.band(0.0, 500.0, 2f, 0, 0))
  }

  @Test
  fun clearsOnZeroHeight() {
    assertNull(BackGestureGuard.band(100.0, 0.0, 2f, 0, 0))
  }
}
