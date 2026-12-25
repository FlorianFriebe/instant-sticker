package com.frieb.wasticker.render

import org.junit.Assert.assertEquals
import org.junit.Test

/** The same values as src/__tests__/curveMath.test.ts, so preview and sticker cannot drift apart. */
class SettingCurveTest {
  private val points =
    listOf(CurvePoint(1_000.0, 1.0), CurvePoint(2_000.0, 0.25, hard = true), CurvePoint(3_000.0, 4.0))
  private val tempo = SettingCurve(points, 1.0, logarithmic = true)
  private val map = TimeMap.of(points, 1.0, 500.0, 4_000.0)

  @Test
  fun easesHoldsAndJumps() {
    val expected = mapOf(
      0.0 to 1.0,
      1_250.0 to 0.805245,
      1_500.0 to 0.5,
      2_500.0 to 0.25,
      3_000.0 to 4.0,
      9_000.0 to 4.0
    )
    for ((ms, value) in expected) assertEquals("at $ms", value, tempo.valueAt(ms), 1e-5)
    val volume = SettingCurve(listOf(CurvePoint(0.0, 0.0), CurvePoint(1_000.0, 100.0)), 100.0, logarithmic = false)
    assertEquals(15.625, volume.valueAt(250.0), 1e-9)
    assertEquals(100.0, SettingCurve(emptyList(), 100.0, logarithmic = false).valueAt(5.0), 0.0)
  }

  @Test
  fun mapsClipTimeToStickerTimeAndBack() {
    assertEquals(EXPECTED_TOTAL, map.totalMs, 0.01)
    assertEquals(500.0, map.playedAt(1_000.0), 1e-6)
    assertEquals(EXPECTED_AT_2500, map.playedAt(2_500.0), 0.01)
    for (ms in listOf(600.0, 1_400.0, 2_100.0, 3_700.0)) assertEquals(ms, map.sourceAt(map.playedAt(ms)), 1e-6)
    assertEquals(500.0, map.sourceAt(-5.0), 0.0)
    assertEquals(4_000.0, map.sourceAt(99_999.0), 0.0)
  }

  @Test
  fun constantTempoIsAPlainDivision() {
    assertEquals(1_000.0, TimeMap.of(emptyList(), 2.0, 1_000.0, 3_000.0).totalMs, 1e-6)
    assertEquals(500.0, TimeMap.of(emptyList(), 9.0, 1_000.0, 3_000.0).totalMs, 1e-6)
  }

  @Test
  fun framesShownLongerThanTheClipKeepTheirTime() {
    // 100 + 200 (held, so 400) + 300 ms at 2x, read from a clip of 600 ms.
    val times = TimeMap.of(emptyList(), 2.0, 0.0, 600.0)
    val timed = FrameTiming.atTempo(listOf("a" to 100, "b" to 400, "c" to 300)) { times.playedOn(it) }
    assertEquals(listOf(50, 200, 150), timed.kept.map { it.second })
    assertEquals(map.totalMs + 25.0, map.playedOn(4_100.0), 1e-6)
    assertEquals(map.playedAt(2_500.0), map.playedOn(2_500.0), 0.0)
  }

  private companion object {
    const val EXPECTED_TOTAL = 6_990.3773
    const val EXPECTED_AT_2500 = 4_740.3773
  }
}
