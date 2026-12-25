package com.frieb.wasticker.media

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sqrt

/**
 * Sound arithmetic for sticker sounds on mono float samples (-1..1): mixing, cutting, tempo,
 * direction, volume, fades, loudness, noise and voice. Pure JVM so it can be unit tested.
 */
object SoundMath {
  /** Rate every sticker sound is built at (Opus works at 48 kHz). */
  const val RATE = 48_000

  /** Target loudness as RMS in dBFS, a little under WhatsApp voice notes. */
  const val TARGET_RMS_DB = -18.0

  private const val PEAK_LIMIT = 0.95f

  /** Mono from interleaved 16-bit PCM with [channels] channels. */
  fun toMono(
    pcm: ShortArray,
    channels: Int,
  ): FloatArray {
    val ch = max(1, channels)
    val frames = pcm.size / ch
    val out = FloatArray(frames)
    for (f in 0 until frames) {
      var sum = 0f
      for (c in 0 until ch) sum += pcm[f * ch + c] / 32768f
      out[f] = sum / ch
    }
    return out
  }

  /** Linear resampling from [fromRate] to [toRate]; also how tempo is changed (pitch goes with it). */
  fun resample(
    input: FloatArray,
    fromRate: Int,
    toRate: Int,
  ): FloatArray {
    if (fromRate == toRate || input.isEmpty()) return input.copyOf()
    val outSize = max(1, (input.size.toLong() * toRate / fromRate).toInt())
    val step = fromRate.toDouble() / toRate
    return FloatArray(outSize) { i ->
      val pos = i * step
      val a = floor(pos).toInt().coerceIn(0, input.size - 1)
      val b = min(a + 1, input.size - 1)
      val t = (pos - a).toFloat()
      input[a] * (1 - t) + input[b] * t
    }
  }

  /** The part from [startMs] to [endMs] at [rate]; clamped to what exists. */
  fun cut(
    input: FloatArray,
    rate: Int,
    startMs: Long,
    endMs: Long,
  ): FloatArray {
    val from = (startMs * rate / 1000).toInt().coerceIn(0, input.size)
    val to = (endMs * rate / 1000).toInt().coerceIn(from, input.size)
    return input.copyOfRange(from, to)
  }

  /**
   * Samples of silence missing before a decoded piece that belongs at [timeUs], when [written]
   * samples are there already: a sound track that starts later than the picture, or a gap in it.
   * Offsets under [toleranceMs] are normal jitter of the time stamps.
   */
  fun silenceBefore(
    timeUs: Long,
    written: Long,
    rate: Int,
    toleranceMs: Int,
  ): Int {
    val missing = timeUs * rate / 1_000_000 - written
    return if (missing > toleranceMs.toLong() * rate / 1000) missing.toInt() else 0
  }

  /** Plays [input] [speed] times as fast (2 = half as long). */
  fun changeTempo(
    input: FloatArray,
    speed: Double,
  ): FloatArray {
    if (speed <= 0.0 || abs(speed - 1.0) < 1e-3) return input.copyOf()
    return resample(input, (RATE * speed).roundToInt(), RATE)
  }

  /** Direction like the sticker: "forward", "reverse" or "pingpong" (forward, then back). */
  fun direction(
    input: FloatArray,
    playback: String,
  ): FloatArray =
    when (playback) {
      "reverse" -> input.reversedArray()
      "pingpong" -> input + input.reversedArray()
      else -> input.copyOf()
    }

  /** Volume in percent (100 = unchanged). */
  fun gain(
    input: FloatArray,
    percent: Int,
  ): FloatArray {
    val g = percent.coerceIn(0, 200) / 100f
    return FloatArray(input.size) { input[it] * g }
  }

  /** Fade in over [inMs] and out over [outMs] (equal-power curve). */
  fun fades(
    input: FloatArray,
    rate: Int,
    inMs: Long,
    outMs: Long,
  ): FloatArray {
    val out = input.copyOf()
    val fin = (inMs * rate / 1000).toInt().coerceIn(0, out.size)
    val fout = (outMs * rate / 1000).toInt().coerceIn(0, out.size)
    for (i in 0 until fin) out[i] *= curve(i.toDouble() / fin)
    for (i in 0 until fout) out[out.size - 1 - i] *= curve(i.toDouble() / fout)
    return out
  }

  private fun curve(t: Double): Float = kotlin.math.sin(t * PI / 2).toFloat()

  /** RMS level in dBFS; very quiet input gives -120. */
  fun rmsDb(input: FloatArray): Double {
    if (input.isEmpty()) return -120.0
    var sum = 0.0
    for (s in input) sum += s * s
    val rms = sqrt(sum / input.size)
    return if (rms < 1e-6) -120.0 else 20 * kotlin.math.log10(rms)
  }

  /**
   * Brings the sound to [TARGET_RMS_DB] (at most +24 dB, so silence stays silence) and keeps
   * peaks under [PEAK_LIMIT] with a soft limiter.
   */
  fun normalize(input: FloatArray): FloatArray {
    val level = rmsDb(input)
    if (level <= -90.0) return input.copyOf()
    val boost = (TARGET_RMS_DB - level).coerceIn(-24.0, 24.0)
    val g = 10.0.pow(boost / 20).toFloat()
    return limit(FloatArray(input.size) { input[it] * g })
  }

  /** Soft limiter: values above the knee bend smoothly towards [PEAK_LIMIT], never past it. */
  fun limit(input: FloatArray): FloatArray {
    val knee = 0.8f
    return FloatArray(input.size) { i ->
      val s = input[i]
      val a = abs(s)
      if (a <= knee) {
        s
      } else {
        val over = (a - knee) / (1 - knee)
        val bent = knee + (PEAK_LIMIT - knee) * (over / (1 + over))
        if (s < 0) -bent else bent
      }
    }
  }

  /**
   * "Rauschen weg": a gentle noise gate. The noise floor is the level of the quietest tenth of
   * 20-ms blocks; blocks near it are turned down, with smooth gain changes so nothing clicks.
   */
  fun denoise(
    input: FloatArray,
    rate: Int,
  ): FloatArray {
    val block = max(1, rate / 50)
    val blocks = (input.size + block - 1) / block
    if (blocks < 10) return input.copyOf()
    val levels =
      DoubleArray(blocks) { b ->
        var sum = 0.0
        val from = b * block
        val to = min(input.size, from + block)
        for (i in from until to) sum += input[i] * input[i]
        sqrt(sum / (to - from))
      }
    val floor = levels.sorted()[blocks / 10]
    val open = max(floor * 3, 1e-4)
    val gains =
      FloatArray(blocks) { b ->
        val l = levels[b]
        when {
          l >= open -> 1f
          l <= floor * 1.2 -> 0.1f
          else -> (0.1 + 0.9 * (l - floor * 1.2) / (open - floor * 1.2)).toFloat()
        }
      }
    val out = FloatArray(input.size)
    for (i in input.indices) {
      // Interpolate between block centres so the gain glides.
      val pos = i.toDouble() / block - 0.5
      val a = floor(pos).toInt().coerceIn(0, blocks - 1)
      val b = min(a + 1, blocks - 1)
      val t = (pos - a).coerceIn(0.0, 1.0).toFloat()
      out[i] = input[i] * (gains[a] * (1 - t) + gains[b] * t)
    }
    return out
  }

  /**
   * "Stimme": shifts the pitch by [semitones] (-12..12) and keeps the length, with overlapping
   * 40-ms grains (Hann window) read at the new speed.
   */
  fun shiftPitch(
    input: FloatArray,
    rate: Int,
    semitones: Int,
  ): FloatArray {
    if (semitones == 0 || input.isEmpty()) return input.copyOf()
    val ratio = 2.0.pow(semitones.coerceIn(-12, 12) / 12.0)
    val grain = max(64, rate / 25)
    val hop = grain / 2
    val out = FloatArray(input.size)
    val window = FloatArray(grain) { (0.5 - 0.5 * cos(2 * PI * it / grain)).toFloat() }
    var start = 0
    while (start < input.size) {
      for (i in 0 until grain) {
        val o = start + i
        if (o >= out.size) break
        val src = start + i * ratio
        val a = floor(src).toInt()
        if (a >= input.size - 1) continue
        val t = (src - a).toFloat()
        out[o] += (input[a] * (1 - t) + input[a + 1] * t) * window[i]
      }
      start += hop
    }
    return out
  }

  /** Peaks 0..1 in [buckets] equal parts, for the sound track's waveform. */
  fun waveform(
    input: FloatArray,
    buckets: Int,
  ): FloatArray {
    val n = max(1, buckets)
    if (input.isEmpty()) return FloatArray(n)
    return FloatArray(n) { b ->
      val from = (b.toLong() * input.size / n).toInt()
      val to = max(from + 1, ((b + 1).toLong() * input.size / n).toInt()).coerceAtMost(input.size)
      var peak = 0f
      for (i in from until to) peak = max(peak, abs(input[i]))
      min(1f, peak)
    }
  }

  /** 16-bit PCM for the encoder. */
  fun toPcm16(input: FloatArray): ShortArray =
    ShortArray(input.size) { (input[it].coerceIn(-1f, 1f) * 32767f).roundToInt().toShort() }

  /** Length in ms of [samples] at [rate]. */
  fun durationMs(
    samples: Int,
    rate: Int,
  ): Long = samples.toLong() * 1000 / rate

  /** Encoder bitrates to try, best first, so a sound of [durationMs] fits [maxBytes] (with room for headers). */
  fun bitratesFor(
    durationMs: Long,
    maxBytes: Int,
  ): List<Int> {
    val seconds = max(1.0, durationMs / 1000.0)
    val fits = ((maxBytes * 0.85 * 8) / seconds).toInt()
    return listOf(48_000, 32_000, 24_000, 16_000, 12_000).filter { it <= fits }.ifEmpty { listOf(12_000) }
  }

  /**
   * WhatsApp refuses MP4 sounds with an edit list. Renames every "edts" box to "free" (same size,
   * so all offsets stay right); players then ignore it.
   */
  fun stripEditLists(mp4: ByteArray): ByteArray {
    val out = mp4.copyOf()
    val containers = setOf("moov", "trak")

    fun walk(
      from: Int,
      to: Int,
    ) {
      var at = from
      while (at + 8 <= to) {
        val size = be32(out, at)
        val type = String(out, at + 4, 4, Charsets.ISO_8859_1)
        if (size < 8 || at + size > to) return
        when (type) {
          "edts" -> "free".toByteArray(Charsets.ISO_8859_1).copyInto(out, at + 4)
          in containers -> walk(at + 8, at + size)
        }
        at += size
      }
    }
    walk(0, out.size)
    return out
  }

  private fun be32(
    b: ByteArray,
    at: Int,
  ): Int =
    ((b[at].toInt() and 0xFF) shl 24) or ((b[at + 1].toInt() and 0xFF) shl 16) or
      ((b[at + 2].toInt() and 0xFF) shl 8) or (b[at + 3].toInt() and 0xFF)
}
