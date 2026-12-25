package com.frieb.wasticker.media

import com.frieb.wasticker.packs.StickerSoundRules
import com.frieb.wasticker.render.CurvePoint
import com.frieb.wasticker.render.SettingCurve
import com.frieb.wasticker.render.TimeMap
import kotlin.math.roundToInt

/**
 * How a sticker sound is made from its source, and the order the steps run in. Pure JVM:
 * [apply] works on mono samples at [SoundMath.RATE].
 */
data class SoundRecipe(
  /** Part of the source, in ms of the source. */
  val startMs: Long,
  val endMs: Long,
  /** Volume in percent, 0..200. */
  val volume: Int = 100,
  /** Same tempo as the sticker (Trimmen → Tempo). */
  val speed: Double = 1.0,
  /** "Kurven" (#420): tempo and volume along the picture's range, in ms from its start; empty = constant. */
  val tempo: List<CurvePoint> = emptyList(),
  val levels: List<CurvePoint> = emptyList(),
  /** "Rückwärts": the sound runs backwards, like the frames. */
  val reverse: Boolean = false,
  /** "Hin und her": the sound runs forth, then back. */
  val bounce: Boolean = false,
  /** Silence before the sound (unlinked sound starting later than the range), in source time. */
  val padStartMs: Long = 0,
  /** "Einpassen": the sound's own tempo with constant pitch (2 = half as long). */
  val stretch: Double = 1.0,
  /** Length of the picture's range in source time: the sound is filled with silence up to it; 0 = as it is. */
  val lengthMs: Long = 0,
  val fadeInMs: Long = 0,
  val fadeOutMs: Long = 0,
  /** "Angleichen": even loudness (on by default). */
  val normalize: Boolean = true,
  /** "Rauschen weg". */
  val denoise: Boolean = false,
  /** "Stimme": semitones up or down. */
  val pitch: Int = 0,
  /** "Stimme klar". */
  val clear: Boolean = false,
  /** "Echo", "Telefon" or "Roboter" ([SoundEffects]); null = none. */
  val effect: String? = null,
) {
  /** The finished sound, at most [StickerSoundRules.MAX_DURATION_MS] long. */
  fun apply(source: FloatArray): FloatArray {
    val rate = SoundMath.RATE
    var s = SoundMath.cut(source, rate, startMs, endMs)
    if (denoise) s = SoundMath.denoise(s, rate)
    if (clear) s = SoundEffects.clearVoice(s, rate)
    if (normalize) s = SoundMath.normalize(s)
    if (pitch != 0) s = SoundMath.shiftPitch(s, rate, pitch)
    s = SoundStretch.stretch(s, rate, stretch)
    // Silence around the sound, so it is exactly as long as the picture.
    val before = (padStartMs * rate / 1000).toInt().coerceAtLeast(0)
    var after = ((lengthMs * rate / 1000).toInt() - before - s.size).coerceAtLeast(0)
    if (effect == SoundEffects.ECHO && after > 0) {
      // The last word may ring on where nothing else sounds.
      val tail = minOf(after, (SoundEffects.ECHO_TAIL_MS * rate / 1000).toInt())
      s = s.copyOf(s.size + tail)
      after -= tail
    }
    s = SoundEffects.apply(s, rate, effect)
    if (before > 0 || after > 0) s = FloatArray(before) + s + FloatArray(after)
    if (levels.isNotEmpty()) s = level(s, SettingCurve(levels, 100.0, logarithmic = false))
    // The same calculation as for the pictures; the pitch stays as it is.
    val range = s.size * 1000.0 / rate
    val times = TimeMap.of(tempo, speed, 0.0, range)
    if (tempo.isNotEmpty() || speed != 1.0) {
      // Only the sound itself is stretched, so the silence around it stays exactly silent.
      val from = (times.playedAt(before * 1000.0 / rate) * rate / 1000).roundToInt()
      val to = (times.playedAt(range - after * 1000.0 / rate) * rate / 1000).roundToInt()
      val sound = SoundStretch.follow(s.copyOfRange(before, s.size - after), rate, to - from) {
        times.sourceAt((from + it) * 1000.0 / rate) * rate / 1000 - before
      }
      val total = (times.totalMs * rate / 1000).roundToInt()
      s = FloatArray(from) + sound + FloatArray((total - to).coerceAtLeast(0))
    }
    if (reverse) s = SoundMath.direction(s, "reverse")
    if (bounce) s = SoundMath.direction(s, "pingpong")
    if (volume != 100) s = SoundMath.gain(s, volume)
    s = SoundMath.limit(s)
    val full = s.size
    val maxSamples = (StickerSoundRules.MAX_DURATION_MS * rate / 1000).toInt()
    if (s.size > maxSamples) s = s.copyOf(maxSamples)
    // Fades belong to the sound itself, not to the silence around it.
    val first = times.playedAt(before * 1000.0 / rate) * rate / 1000
    val last = (times.totalMs - times.playedAt(range - after * 1000.0 / rate)) * rate / 1000
    val lead = if (reverse) last else first
    val tail = if (bounce) {
      lead
    } else if (reverse) {
      first
    } else {
      last
    }
    val from = lead.toInt().coerceIn(0, s.size)
    val to = (full - tail.toInt()).coerceIn(from, s.size)
    // A short fade always, so the loop does not click; longer when asked.
    SoundMath.fades(s.copyOfRange(from, to), rate, maxOf(fadeInMs, 5), maxOf(fadeOutMs, 15)).copyInto(s, from)
    return s
  }

  /** Volume along the range, read every millisecond. */
  private fun level(
    input: FloatArray,
    curve: SettingCurve,
  ): FloatArray {
    val perMs = SoundMath.RATE / 1000
    var gain = 1f
    return FloatArray(input.size) { i ->
      if (i % perMs == 0) gain = (curve.valueAt(i.toDouble() / perMs).coerceIn(0.0, 200.0) / 100).toFloat()
      input[i] * gain
    }
  }
}
