package com.frieb.wasticker.motion

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs

/** The dot matrix while a sticker is being made (#426): level, free space and both rings. */
class DotWaveTest {
  private data class Dot(val x: Float, val y: Float, val radius: Float, val alpha: Float, val filled: Boolean)

  private val area = DotWaveArea(390f, 585f, 195f, 257f, 270f, 68f, 555f)

  private fun dots(
    level: Float,
    sinceStart: Float = 5f,
    sinceEnd: Float? = null,
    time: Float = 5f,
    on: DotWaveArea = area,
  ): List<Dot> {
    val out = mutableListOf<Dot>()
    val moment = DotWaveMoment(time, sinceStart, sinceEnd, level)
    DotWave(on).forEachDot(moment) { x, y, radius, alpha, filled -> out += Dot(x, y, radius, alpha, filled) }
    return out
  }

  private fun List<Dot>.orange() = filter { it.filled && it.alpha > 0.1f }

  @Test
  fun orangeRisesWithTheLevel() {
    val heights = listOf(0.2f, 0.5f, 0.8f).map { level -> dots(level).orange().minOf { it.y } }
    assertTrue(heights[0] > heights[1] && heights[1] > heights[2])
    assertTrue(dots(0f).orange().all { it.y > 500 })
    assertTrue(dots(1f).none { !it.filled && it.alpha > 0.1f })
  }

  @Test
  fun leavesHeaderEdgesAndStickerFree() {
    for (dot in dots(1f).filter { it.alpha > 0.05f }) {
      assertTrue("header $dot", dot.y > area.top)
      assertTrue("sticker $dot", abs(dot.x - 195) > 100 || abs(dot.y - 257) > 100)
      assertTrue("edge $dot", dot.x > 5 && dot.x < 385)
    }
  }

  @Test
  fun dotsDifferInSizeAndPulse() {
    val now = dots(1f).orange()
    assertTrue(now.minOf { it.radius } < 2.5f && now.maxOf { it.radius } > 5f)
    val later = dots(1f, time = 5.5f).associateBy { it.x to it.y }
    assertTrue(now.count { abs(it.radius - (later[it.x to it.y]?.radius ?: 0f)) > 0.5f } > now.size / 2)
  }

  @Test
  fun firstRingRunsOutwards() {
    fun reach(at: Float) = dots(0f, sinceStart = at).orange().maxOf { it.y }
    assertTrue(reach(0.15f) < reach(0.25f))
  }

  @Test
  fun secondRingClearsEveryDotInTime() {
    assertTrue(dots(1f, sinceEnd = 0.1f).isNotEmpty())
    assertEquals(0, dots(1f, sinceEnd = DotWave.CLEAR_SECONDS).size)
    val tablet = DotWaveArea(800f, 1000f, 400f, 380f, 270f, 68f, 950f)
    assertEquals(0, dots(1f, sinceEnd = DotWave.CLEAR_SECONDS, on = tablet).size)
  }

  @Test
  fun levelFollowsWithoutOvershoot() {
    var shown = 0f
    repeat(60) { shown = DotWave.follow(shown, 0.5f, 1 / 60f) }
    assertEquals(0.5f, shown, 0.01f)
  }
}
