package com.frieb.wasticker.media

import com.frieb.wasticker.packs.StickerSoundRules
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.sin

class SoundMathTest {
  private val rate = SoundMath.RATE

  private fun tone(
    ms: Int,
    hz: Double = 440.0,
    amp: Float = 0.5f,
  ) = FloatArray(rate * ms / 1000) { (amp * sin(2 * PI * hz * it / rate)).toFloat() }

  @Test
  fun mixesStereoToMono() {
    val mono = SoundMath.toMono(shortArrayOf(16384, 0, -16384, -16384), 2)
    assertArrayEquals(floatArrayOf(0.25f, -0.5f), mono, 1e-4f)
  }

  @Test
  fun resamplesAndChangesTempo() {
    assertEquals(48_000, SoundMath.resample(FloatArray(44_100), 44_100, 48_000).size)
    assertEquals(24_000, SoundMath.changeTempo(FloatArray(48_000), 2.0).size)
    assertEquals(96_000, SoundMath.changeTempo(FloatArray(48_000), 0.5).size)
  }

  @Test
  fun cutsAndPlaysBackwards() {
    val s = FloatArray(rate) { it.toFloat() }
    val part = SoundMath.cut(s, rate, 250, 500)
    assertEquals(rate / 4, part.size)
    assertEquals(rate / 4f, part[0], 0f)
    assertEquals(part.last(), SoundMath.direction(part, "reverse")[0], 0f)
    assertEquals(part.size * 2, SoundMath.direction(part, "pingpong").size)
    assertEquals(0, SoundMath.cut(s, rate, 2000, 3000).size)
  }

  @Test
  fun fadesStartAndEndAtSilence() {
    val s = SoundMath.fades(FloatArray(rate) { 1f }, rate, 100, 100)
    assertEquals(0f, s[0], 1e-6f)
    assertTrue(s.last() < 0.01f)
    assertEquals(1f, s[rate / 2], 1e-6f)
  }

  @Test
  fun normalizeBringsQuietAndLoudToTheSameLevelWithoutClipping() {
    val quiet = SoundMath.normalize(tone(1000, amp = 0.02f))
    val loud = SoundMath.normalize(tone(1000, amp = 0.9f))
    assertEquals(SoundMath.rmsDb(quiet), SoundMath.rmsDb(loud), 1.5)
    assertTrue(loud.all { abs(it) <= 0.95f })
    // Silence stays silence.
    assertTrue(SoundMath.normalize(FloatArray(100)).all { it == 0f })
  }

  @Test
  fun denoiseTurnsDownTheHissButKeepsTheVoice() {
    val hiss = FloatArray(rate) { ((it * 7919 % 200) - 100) / 10_000f }
    val voice = tone(500, amp = 0.5f)
    val mixed = hiss + FloatArray(voice.size) { voice[it] + hiss[it % hiss.size] }
    val out = SoundMath.denoise(mixed, rate)
    val quietPart = out.copyOfRange(rate / 10, rate / 2)
    val loudPart = out.copyOfRange(rate + rate / 10, rate + rate / 3)
    assertTrue(SoundMath.rmsDb(quietPart) < SoundMath.rmsDb(hiss) - 10)
    assertEquals(SoundMath.rmsDb(voice), SoundMath.rmsDb(loudPart), 1.5)
  }

  @Test
  fun pitchShiftKeepsTheLength() {
    val s = tone(500)
    assertEquals(s.size, SoundMath.shiftPitch(s, rate, 5).size)
    assertEquals(s.size, SoundMath.shiftPitch(s, rate, -5).size)
  }

  @Test
  fun waveformHasOnePeakPerBucket() {
    val w = SoundMath.waveform(FloatArray(1000) { if (it < 500) 0.1f else -0.8f }, 4)
    assertArrayEquals(floatArrayOf(0.1f, 0.1f, 0.8f, 0.8f), w, 1e-6f)
    assertEquals(8, SoundMath.waveform(FloatArray(0), 8).size)
  }

  @Test
  fun bitratesFitTheSizeLimit() {
    val rates = SoundMath.bitratesFor(10_000, StickerSoundRules.MAX_BYTES)
    assertEquals(48_000, rates.first())
    assertTrue(rates.all { it * 10 / 8 <= StickerSoundRules.MAX_BYTES })
  }

  @Test
  fun stripsEditListsSoWhatsAppTakesTheM4a() {
    val m4a = StickerSoundRulesTestHelper.m4a(3.0, editList = true)
    assertTrue(StickerSoundRules.check("a.m4a", m4a) is StickerSoundRules.Check.Bad)
    val fixed = SoundMath.stripEditLists(m4a)
    assertEquals(StickerSoundRules.Check.Ok(3_000L), StickerSoundRules.check("a.m4a", fixed))
    assertEquals(m4a.size, fixed.size)
  }

  @Test
  fun recipeNeverMakesMoreThanTenSeconds() {
    val src = tone(30_000)
    val out = SoundRecipe(startMs = 0, endMs = 30_000).apply(src)
    assertEquals(StickerSoundRules.MAX_DURATION_MS * rate / 1000, out.size.toLong())
    val slow = SoundRecipe(startMs = 0, endMs = 2_000, speed = 0.5, bounce = true).apply(src)
    assertEquals(8L * rate, slow.size.toLong())
    assertEquals(0f, slow[0], 1e-3f)
  }

  @Test
  fun recipePadsSilenceBeforeALaterSound() {
    val out = SoundRecipe(startMs = 0, endMs = 1_000, padStartMs = 500, normalize = false).apply(tone(1_000))
    assertEquals(rate * 3 / 2, out.size)
    assertTrue(out.copyOfRange(0, rate / 2).all { it == 0f })
  }

  @Test
  fun recipeFillsAShortSoundUpToThePicture() {
    val sound = SoundRecipe(startMs = 0, endMs = 1_000, padStartMs = 500, lengthMs = 4_000, normalize = false)
    fun silent(s: FloatArray, fromMs: Int, toMs: Int) =
      s.copyOfRange(fromMs * rate / 1000, toMs * rate / 1000).all { it == 0f }

    val plain = sound.apply(tone(1_000))
    assertEquals(4 * rate, plain.size)
    assertTrue(silent(plain, 0, 500) && silent(plain, 1_500, 4_000))
    assertFalse(silent(plain, 510, 1_490))

    // Backwards and twice as fast: the silence after the sound comes first.
    val fast = sound.copy(speed = 2.0, reverse = true).apply(tone(1_000))
    assertEquals(2 * rate, fast.size)
    assertTrue(silent(fast, 0, 1_249) && silent(fast, 1_751, 2_000))

    assertEquals(8 * rate, sound.copy(bounce = true).apply(tone(1_000)).size)
  }

  @Test
  fun fadesBelongToTheSoundNotToTheSilence() {
    val out = SoundRecipe(startMs = 0, endMs = 1_000, padStartMs = 1_000, lengthMs = 3_000, fadeInMs = 500)
      .copy(normalize = false)
      .apply(FloatArray(rate) { 0.5f })
    assertTrue(out[rate + rate / 20] < 0.2f)
    assertEquals(0.5f, out[rate + rate * 3 / 4], 0.01f)
  }

  @Test
  fun aLateSoundTrackStartsWithSilence() {
    assertEquals(rate / 2, SoundMath.silenceBefore(500_000, 0, rate, 5))
    assertEquals(0, SoundMath.silenceBefore(4_000, 0, rate, 5))
    assertEquals(0, SoundMath.silenceBefore(1_000_000, rate.toLong(), rate, 40))
    assertEquals(rate, SoundMath.silenceBefore(2_000_000, rate.toLong(), rate, 40))
    // Encoder delay: time stamps before zero.
    assertEquals(0, SoundMath.silenceBefore(-21_000, 0, rate, 5))
  }

  @Test
  fun recipeAtZeroVolumeIsSilent() {
    val out = SoundRecipe(startMs = 0, endMs = 1_000, volume = 0).apply(tone(1_000))
    assertTrue(out.all { it == 0f })
  }
}
