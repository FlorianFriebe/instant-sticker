package com.frieb.wasticker.render

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class TextShapesTest {
  @Test
  fun unknownShapeIsNone() {
    assertEquals(TextShapes.NONE, TextShapes.normalize(null))
    assertEquals(TextShapes.NONE, TextShapes.normalize("cloud"))
    assertEquals(TextShapes.BUBBLE, TextShapes.normalize("bubble"))
  }

  @Test
  fun bodySurroundsTextWithPadding() {
    val b = TextShapes.body(TextShapes.BANNER, 100f, 50f, 80f, 20f, 20f)
    assertEquals(100f - 40f - 11f, b.left, 0.01f)
    assertEquals(100f + 40f + 11f, b.right, 0.01f)
    assertEquals(50f - 10f - 7f, b.top, 0.01f)
    assertEquals(0f, b.radius, 0f)
  }

  @Test
  fun bubbleIsRoundButNotPastHalfHeight() {
    val b = TextShapes.body(TextShapes.BUBBLE, 0f, 0f, 200f, 20f, 20f)
    assertTrue(b.radius > 0f)
    assertTrue(b.radius <= b.height / 2f + 0.01f)
  }

  @Test
  fun tailHangsBelowBody() {
    val b = TextShapes.body(TextShapes.BUBBLE, 0f, 0f, 200f, 20f, 20f)
    val t = TextShapes.tail(b, 20f)
    assertTrue(t.tipY > b.bottom)
    assertTrue(t.baseLeft > b.left && t.baseRight < b.right)
  }

  @Test
  fun reachCoversTailAndNotch() {
    val size = 20f
    val b = TextShapes.body(TextShapes.BUBBLE, 0f, 0f, 100f, size, size)
    val tail = TextShapes.tail(b, size)
    assertTrue(TextShapes.reach(TextShapes.BUBBLE, size, size) >= tail.tipY - size / 2f)
    val banner = TextShapes.body(TextShapes.BANNER, 0f, 0f, 100f, size, size)
    val reach = TextShapes.reach(TextShapes.BANNER, size, size)
    assertTrue(reach >= (banner.right + TextShapes.notch(banner)) - 50f - 0.01f)
    assertEquals(0f, TextShapes.reach(TextShapes.NONE, size, size), 0f)
  }
}
