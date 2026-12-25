package com.frieb.wasticker.media

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * The sounds of "Trimmen → Ton" beyond pitch: "Stimme klar", "Echo", "Telefon" and "Roboter".
 * Pure Kotlin; every function keeps the length and stays under the limiter's ceiling.
 */
object SoundEffects {
  const val ECHO = "echo"
  const val PHONE = "phone"
  const val ROBOT = "robot"

  /** How long an echo rings on after the sound, where there is silence to fill. */
  const val ECHO_TAIL_MS = 700L

  private const val ECHO_DELAY_MS = 190
  private const val ECHO_FEEDBACK = 0.42f
  private const val ROBOT_HZ = 55.0

  /** The effect called [name]; an unknown one changes nothing. */
  fun apply(
    input: FloatArray,
    rate: Int,
    name: String?,
  ): FloatArray =
    when (name) {
      ECHO -> echo(input, rate)
      PHONE -> phone(input, rate)
      ROBOT -> robot(input, rate)
      else -> input
    }

  /** "Stimme klar": rumble and mud out, consonants up, and quiet words closer to loud ones. */
  fun clearVoice(
    input: FloatArray,
    rate: Int,
  ): FloatArray {
    if (input.isEmpty()) return input
    var s = highPass(rate, 110.0).run(input)
    s = peak(rate, 300.0, -3.0, 1.0).run(s)
    s = peak(rate, 3_200.0, 5.0, 0.9).run(s)
    return SoundMath.limit(compress(s, rate))
  }

  /** Repeats that get quieter each time. */
  fun echo(
    input: FloatArray,
    rate: Int,
  ): FloatArray {
    val delay = rate * ECHO_DELAY_MS / 1000
    val out = input.copyOf()
    for (i in delay until out.size) out[i] += out[i - delay] * ECHO_FEEDBACK
    return SoundMath.limit(out)
  }

  /** The narrow band of a phone line, slightly overdriven, as loud as before. */
  fun phone(
    input: FloatArray,
    rate: Int,
  ): FloatArray {
    var s = input
    repeat(2) { s = lowPass(rate, 3_200.0).run(highPass(rate, 400.0).run(s)) }
    val driven = FloatArray(s.size) { (s[it] * 2.5f).let { v -> v / (1 + abs(v)) } }
    return sameLoudness(input, driven)
  }

  /** A humming metallic voice: the sound times a low tone, with a short comb behind it. */
  fun robot(
    input: FloatArray,
    rate: Int,
  ): FloatArray {
    val comb = rate / 100
    val out = FloatArray(input.size)
    for (i in input.indices) {
      val ring = input[i] * (0.35f + 0.65f * sin(2 * PI * ROBOT_HZ * i / rate).toFloat())
      out[i] = ring + (if (i >= comb) out[i - comb] * 0.45f else 0f)
    }
    return sameLoudness(input, out)
  }

  /** Brings [changed] to the loudness of [original], so an effect is never a volume jump. */
  private fun sameLoudness(
    original: FloatArray,
    changed: FloatArray,
  ): FloatArray {
    val diff = SoundMath.rmsDb(original) - SoundMath.rmsDb(changed)
    if (SoundMath.rmsDb(original) <= -90.0) return changed
    val g = 10.0.pow(diff.coerceIn(-24.0, 24.0) / 20).toFloat()
    return SoundMath.limit(FloatArray(changed.size) { changed[it] * g })
  }

  /** Gentle 2.5 : 1 compressor above -26 dBFS with a little make-up gain. */
  private fun compress(
    input: FloatArray,
    rate: Int,
  ): FloatArray {
    val attack = exp(-1.0 / (rate * 0.005))
    val release = exp(-1.0 / (rate * 0.12))
    val threshold = 0.05
    var level = 0.0
    return FloatArray(input.size) { i ->
      val a = abs(input[i]).toDouble()
      val k = if (a > level) attack else release
      level = k * level + (1 - k) * a
      val gain = if (level > threshold) (level / threshold).pow(1 / 2.5 - 1) else 1.0
      (input[i] * gain * 1.8).toFloat()
    }
  }

  /** Second-order filter (RBJ cookbook), already divided by a0. */
  private class Biquad(
    private val b0: Double,
    private val b1: Double,
    private val b2: Double,
    private val a1: Double,
    private val a2: Double,
  ) {
    fun run(input: FloatArray): FloatArray {
      var x1 = 0.0
      var x2 = 0.0
      var y1 = 0.0
      var y2 = 0.0
      return FloatArray(input.size) { i ->
        val x = input[i].toDouble()
        val y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        x2 = x1
        x1 = x
        y2 = y1
        y1 = y
        y.toFloat()
      }
    }
  }

  private fun highPass(
    rate: Int,
    hz: Double,
  ): Biquad {
    val w = 2 * PI * hz / rate
    val alpha = sin(w) / sqrt(2.0)
    val a0 = 1 + alpha
    val c = cos(w)
    return Biquad((1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, -2 * c / a0, (1 - alpha) / a0)
  }

  private fun lowPass(
    rate: Int,
    hz: Double,
  ): Biquad {
    val w = 2 * PI * hz / rate
    val alpha = sin(w) / sqrt(2.0)
    val a0 = 1 + alpha
    val c = cos(w)
    return Biquad((1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0, -2 * c / a0, (1 - alpha) / a0)
  }

  private fun peak(
    rate: Int,
    hz: Double,
    db: Double,
    q: Double,
  ): Biquad {
    val w = 2 * PI * hz / rate
    val g = 10.0.pow(db / 40)
    val alpha = sin(w) / (2 * q)
    val a0 = 1 + alpha / g
    val c = cos(w)
    return Biquad((1 + alpha * g) / a0, -2 * c / a0, (1 - alpha * g) / a0, -2 * c / a0, (1 - alpha / g) / a0)
  }
}
