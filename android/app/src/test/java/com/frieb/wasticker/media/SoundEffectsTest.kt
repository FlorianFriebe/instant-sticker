package com.frieb.wasticker.media

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.sin

class SoundEffectsTest {
  private val rate = SoundMath.RATE

  private fun tone(
    hz: Int,
    ms: Int = 1_000,
    level: Double = 0.4,
  ) = FloatArray(rate * ms / 1000) { (level * sin(2 * PI * hz * it / rate)).toFloat() }

  private fun peakOf(s: FloatArray) = s.maxOf { abs(it) }

  @Test
  fun everyEffectKeepsTheLengthAndNeverOverdrives() {
    val loud = tone(900, level = 0.95)
    val made = listOf(SoundEffects.ECHO, SoundEffects.PHONE, SoundEffects.ROBOT).map {
      SoundEffects.apply(loud, rate, it)
    } + SoundEffects.clearVoice(loud, rate)
    for (s in made) {
      assertEquals(loud.size, s.size)
      assertTrue("peak ${peakOf(s)}", peakOf(s) <= 0.96f)
      assertTrue(s.all { it.isFinite() })
      assertTrue(SoundMath.rmsDb(s) > -30.0)
    }
  }

  @Test
  fun silenceAndEmptySoundsStayQuiet() {
    for (name in listOf(SoundEffects.ECHO, SoundEffects.PHONE, SoundEffects.ROBOT)) {
      assertEquals(0f, peakOf(SoundEffects.apply(FloatArray(rate), rate, name)), 1e-6f)
      assertEquals(0, SoundEffects.apply(FloatArray(0), rate, name).size)
    }
    assertEquals(0, SoundEffects.clearVoice(FloatArray(0), rate).size)
  }

  @Test
  fun anUnknownEffectChangesNothing() {
    val s = tone(500, 100)
    assertSame(s, SoundEffects.apply(s, rate, "none"))
    assertSame(s, SoundEffects.apply(s, rate, null))
  }

  @Test
  fun echoRepeatsQuieter() {
    val s = tone(500, 100) + FloatArray(rate)
    val out = SoundEffects.echo(s, rate)
    val first = out.copyOfRange(rate * 190 / 1000, rate * 290 / 1000)
    val second = out.copyOfRange(rate * 380 / 1000, rate * 480 / 1000)
    assertTrue(SoundMath.rmsDb(first) > -25.0)
    assertTrue(SoundMath.rmsDb(second) < SoundMath.rmsDb(first) - 5)
  }

  @Test
  fun phoneCutsBassAndTrebleButNotTheMiddle() {
    val mix = { hz: Int -> SoundEffects.phone(SoundMath.gain(tone(1_000), 50).plusTone(hz), rate) }
    assertTrue(share(mix(80), 80) < 0.1)
    assertTrue(share(mix(9_000), 9_000) < 0.15)
    assertTrue(share(mix(1_800), 1_800) > 0.5)
  }

  @Test
  fun clearVoiceTakesRumbleOutAndLiftsQuietWords() {
    assertTrue(SoundMath.rmsDb(SoundEffects.clearVoice(tone(40), rate)) < SoundMath.rmsDb(tone(40)) - 9)
    val quiet = SoundMath.rmsDb(SoundEffects.clearVoice(tone(1_000, level = 0.05), rate))
    val loud = SoundMath.rmsDb(SoundEffects.clearVoice(tone(1_000, level = 0.8), rate))
    val before = SoundMath.rmsDb(tone(1_000, level = 0.8)) - SoundMath.rmsDb(tone(1_000, level = 0.05))
    assertTrue(loud - quiet < before - 6)
  }

  @Test
  fun recipeWithoutTheNewFieldsSoundsAsBefore() {
    val s = tone(500, 2_000)
    val old = SoundRecipe(startMs = 0, endMs = 2_000, denoise = true)
    assertArrayEquals(old.apply(s), old.copy(clear = false, effect = "none").apply(s), 0f)
  }

  @Test
  fun echoRingsOnIntoTheSilenceAndKeepsTheLength() {
    val base = SoundRecipe(startMs = 0, endMs = 500, lengthMs = 2_000)
    val dry = base.apply(tone(500, 500))
    val wet = base.copy(effect = SoundEffects.ECHO).apply(tone(500, 500))
    assertEquals(dry.size, wet.size)
    assertEquals(0f, peakOf(dry.copyOfRange(rate * 6 / 10, rate)), 1e-6f)
    assertTrue(SoundMath.rmsDb(wet.copyOfRange(rate * 6 / 10, rate * 7 / 10)) > -45.0)
  }

  private fun FloatArray.plusTone(hz: Int): FloatArray {
    val other = tone(hz)
    return FloatArray(size) { this[it] + other[it] * 0.5f }
  }

  /** Strength of [hz] in [s] next to 1 kHz. */
  private fun share(
    s: FloatArray,
    hz: Int,
  ) = strength(s, hz) / strength(s, 1_000)

  private fun strength(
    s: FloatArray,
    hz: Int,
  ): Double {
    var re = 0.0
    var im = 0.0
    for (i in s.indices) {
      re += s[i] * kotlin.math.cos(2 * PI * hz * i / rate)
      im += s[i] * sin(2 * PI * hz * i / rate)
    }
    return kotlin.math.sqrt(re * re + im * im)
  }
}
