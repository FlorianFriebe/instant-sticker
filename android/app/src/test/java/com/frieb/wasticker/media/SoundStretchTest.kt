package com.frieb.wasticker.media

import com.frieb.wasticker.render.CurvePoint
import com.frieb.wasticker.render.FrameTiming
import com.frieb.wasticker.render.TimeMap
import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.sin

class SoundStretchTest {
  private val rate = SoundMath.RATE

  private fun tone(
    hz: Int,
    ms: Int,
  ) = FloatArray(rate * ms / 1000) { (0.5 * sin(2 * PI * hz * it / rate)).toFloat() }

  private fun crossings(s: FloatArray) = (1 until s.size).count { s[it - 1] < 0 && s[it] >= 0 }

  @Test
  fun changesTheLengthAndKeepsPitchAndLoudness() {
    val sound = tone(440, 2_000)
    for (tempo in listOf(0.5, 0.8, 1.3, 2.0)) {
      val out = SoundStretch.stretch(sound, rate, tempo)
      assertEquals(sound.size / tempo, out.size.toDouble(), 1.0)
      val hz = crossings(out) * rate / out.size.toDouble()
      assertEquals("tempo $tempo", 440.0, hz, 9.0)
      val middle = out.copyOfRange(rate / 10, out.size - rate / 5)
      assertEquals("tempo $tempo", SoundMath.rmsDb(sound), SoundMath.rmsDb(middle), 1.0)
      assertTrue(out.all { abs(it) <= 0.75f })
    }
  }

  @Test
  fun leavesTheSoundAloneAtNormalTempo() {
    val sound = tone(440, 100)
    assertSame(sound, SoundStretch.stretch(sound, rate, 1.0))
    assertEquals(sound.size / 2, SoundStretch.stretch(tone(440, 50), rate, 1.0).size)
  }

  @Test
  fun fittedSoundIsAsLongAsThePicture() {
    val out = SoundRecipe(
      startMs = 0,
      endMs = 3_000,
      stretch = 1.5,
      lengthMs = 2_000,
      speed = 2.0
    ).apply(tone(300, 3_000))
    assertEquals(rate, out.size)
  }

  @Test
  fun soundOnATempoCurveIsAsLongAsThePictureAndKeepsItsPitch() {
    val tempo = listOf(CurvePoint(400.0, 0.5), CurvePoint(1_500.0, 2.0, hard = true), CurvePoint(2_200.0, 1.0))
    val sound = SoundRecipe(startMs = 0, endMs = 3_000, lengthMs = 3_000, tempo = tempo, normalize = false)
    val out = sound.apply(tone(440, 3_000))
    val times = TimeMap.of(tempo, 1.0, 0.0, 3_000.0)
    val frames = FrameTiming.atTempo(List(90) { it to if (it % 3 == 2) 34 else 33 }) { times.playedAt(it) }
    val pictureMs = frames.kept.sumOf { it.second }
    assertEquals(pictureMs.toDouble(), out.size * 1000.0 / rate, 1.0)
    assertEquals(440.0, crossings(out) * rate / out.size.toDouble(), 9.0)
  }

  @Test
  fun volumePointsTurnTheSoundDownAndUp() {
    val levels = listOf(CurvePoint(0.0, 0.0), CurvePoint(1_000.0, 100.0, hard = true), CurvePoint(2_000.0, 25.0))
    val out = SoundRecipe(startMs = 0, endMs = 3_000, levels = levels, normalize = false).apply(tone(440, 3_000))
    val db = { ms: Int -> SoundMath.rmsDb(out.copyOfRange(rate * ms / 1000, rate * (ms + 200) / 1000)) }
    assertTrue(db(0) < db(1_400) - 20)
    assertEquals(db(1_100), db(1_700), 0.1)
    assertEquals(db(1_400) - 12.04, db(2_400), 0.1)
  }
}
