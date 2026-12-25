package com.frieb.wasticker.media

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
}
