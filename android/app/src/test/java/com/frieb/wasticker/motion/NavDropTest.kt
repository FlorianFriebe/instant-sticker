package com.frieb.wasticker.motion

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** The bottom nav's marker: one smooth piece on the whole way, no spikes and no waves. */
class NavDropTest {
  private val slots = NavDropSlots(7f, 131f, 144f, 111f, 24f)

  /** Moves the drop from [from] to [to] in [frames] frames and looks at every one of them. */
  private fun NavDrop.travel(from: Float, to: Float, frames: Int, look: (NavDrop) -> Unit = {}) {
    for (n in 1..frames) {
      advance(from + (to - from) * n / frames, FRAME)
      look(this)
    }
  }

  private fun NavDrop.rest(frames: Int = 240) = repeat(frames) { advance(position, FRAME) }

  @Test
  fun restsExactlyBehindTheOpenTab() {
    val drop = NavDrop(slots)
    assertTrue(drop.settled)
    assertEquals(NavDropShape(7f, 138f, 24f, 24f, 0f), drop.shape())
    drop.jumpTo(1f)
    assertEquals(144f, drop.shape().left, 0.01f)
    assertEquals(255f, drop.shape().right, 0.01f)
  }

  @Test
  fun staysOneSmoothPieceInsideTheDockInBothDirections() {
    val drop = NavDrop(slots)
    val look = { shown: NavDrop ->
      val shape = shown.shape()
      assertTrue("inside the dock: $shape", shape.left > 5 && shape.right < 257)
      assertTrue("both ends are there: $shape", shape.to >= shape.from)
      var before = shape.leftRadius
      for (n in 0..48) {
        val half = shape.halfHeight(n / 48f)
        assertTrue("neck at $n: $half", half > 10 && half < 25)
        // No spikes, no rim: neighbouring points hardly differ.
        assertEquals("step at $n", before, half, 1.2f)
        before = half
      }
      assertEquals(shape.rightRadius, before, 0.01f)
    }
    drop.travel(0f, 1f, 25, look)
    drop.rest()
    drop.travel(1f, 0f, 25, look)
  }

  @Test
  fun theHeadStaysRoundAndTheTailFollowsInBothDirections() {
    val drop = NavDrop(slots)
    drop.travel(0f, 0.5f, 12)
    assertTrue(drop.shape().rightRadius > drop.shape().leftRadius + 4)
    drop.jumpTo(1f)
    drop.travel(1f, 0.5f, 12)
    assertTrue(drop.shape().leftRadius > drop.shape().rightRadius + 4)
  }

  @Test
  fun givesWayOnceOnArrivalHardlyVisiblyAndComesToRest() {
    val drop = NavDrop(slots)
    drop.travel(0f, 1f, 20)
    assertFalse(drop.settled)
    var widest = 0f
    repeat(240) {
      drop.advance(1f, FRAME)
      widest = maxOf(widest, drop.shape().rightRadius - 24f)
    }
    assertTrue("gives $widest", widest > 0.1f && widest < 1f)
    assertTrue(drop.settled)
  }

  @Test
  fun aTremblingFingerArrivesOnlyOnce() {
    val calm = NavDrop(slots).apply { travel(0f, 1f, 12) }
    val trembling = NavDrop(slots).apply { travel(0f, 1f, 12) }
    for (at in listOf(0.98f, 1f, 0.97f, 1f)) {
      calm.advance(1f, FRAME)
      trembling.advance(at, FRAME)
    }
    assertEquals(calm.shape().right, trembling.shape().right, 0.01f)
  }

  @Test
  fun turningBackHalfwayKeepsTheShapeWithoutAJump() {
    val drop = NavDrop(slots)
    drop.travel(0f, 0.5f, 12)
    val before = drop.shape()
    drop.advance(0.49f, FRAME)
    val after = drop.shape()
    assertEquals(before.left, after.left, 5f)
    assertEquals(before.right, after.right, 5f)
    assertEquals(before.leftRadius, after.leftRadius, 0.5f)
  }

  private companion object {
    const val FRAME = 1 / 60f
  }
}
