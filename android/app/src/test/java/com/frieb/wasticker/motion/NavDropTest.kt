package com.frieb.wasticker.motion

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** The bottom nav's marker: one piece on the whole way, small spikes, a wave only on landing. */
class NavDropTest {
  private val slots = NavDropSlots(262f, 62f, 7f, 131f, 144f, 111f, 24f)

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
    assertEquals(7f to 138f, drop.ends())
    drop.jumpTo(1f)
    assertEquals(144f, drop.ends().first, 0.01f)
    assertEquals(255f, drop.ends().second, 0.01f)
  }

  @Test
  fun staysOnePieceInsideTheDockInBothDirections() {
    val drop = NavDrop(slots)
    val look = { shown: NavDrop ->
      val points = shown.outline()
      val (left, right) = shown.ends()
      // The outline reaches from the left end to the right one and never touches the middle line in between.
      assertTrue("starts left", points[0] < left + 6)
      assertTrue("ends right", points[points.size - 2] > right - 6)
      assertEquals(0f, points[1], 0.01f)
      assertEquals(0f, points.last(), 0.01f)
      for (n in 0 until points.size / 2) {
        val x = points[2 * n]
        val y = points[2 * n + 1]
        if (x > left + 16 && x < right - 16) assertTrue("neck at $x: $y", y > 10)
        assertTrue("over the dock: $x, $y", x > -4 && x < 266 && y < 35)
      }
    }
    drop.travel(0f, 1f, 25, look)
    drop.rest()
    drop.travel(1f, 0f, 25, look)
  }

  @Test
  fun fastLandingSendsOneWaveAndThenEverythingComesToRest() {
    val drop = NavDrop(slots)
    drop.travel(0f, 1f, 20)
    assertEquals(1, drop.ripples.rings.size)
    drop.rest()
    assertTrue(drop.settled)
    drop.travel(1f, 0f, 20)
    assertEquals(1, drop.ripples.rings.size)
  }

  @Test
  fun aSlowDragLandsSofterThanATap() {
    val tap = NavDrop(slots).apply { travel(0f, 1f, 20) }
    val drag = NavDrop(slots).apply { travel(0f, 0.75f, 180) }
    assertTrue(drag.ripples.rings.single().strength < tap.ripples.rings.single().strength / 2)
  }

  @Test
  fun aTremblingFingerLandsOnlyOnce() {
    val drop = NavDrop(slots)
    drop.travel(0f, 0.65f, 12)
    for (at in listOf(0.71f, 0.69f, 0.72f, 0.68f, 0.73f)) drop.advance(at, FRAME)
    assertEquals(1, drop.ripples.rings.size)
  }

  @Test
  fun turningBackHalfwayKeepsTheShapeWithoutAJump() {
    val drop = NavDrop(slots)
    drop.travel(0f, 0.5f, 12)
    val before = drop.ends()
    drop.advance(0.49f, FRAME)
    val after = drop.ends()
    assertEquals(before.first, after.first, 5f)
    assertEquals(before.second, after.second, 5f)
  }

  @Test
  fun reachesForTheOtherTabWhileTheFingerRestsOnIt() {
    val drop = NavDrop(slots)
    drop.reaching = true
    drop.rest(60)
    val points = drop.outline()
    assertTrue(points[points.size - 2] > 140)
    drop.reaching = false
    drop.rest()
    assertTrue(drop.settled)
  }

  private companion object {
    const val FRAME = 1 / 60f
  }
}
