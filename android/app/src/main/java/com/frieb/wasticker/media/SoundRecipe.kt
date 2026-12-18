package com.frieb.wasticker.media

import com.frieb.wasticker.packs.StickerSoundRules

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
  /** "Rückwärts": the sound runs backwards, like the frames. */
  val reverse: Boolean = false,
  /** "Hin und her": the sound runs forth, then back. */
  val bounce: Boolean = false,
  /** Silence before the sound (unlinked sound starting later than the range), in source time. */
  val padStartMs: Long = 0,
  val fadeInMs: Long = 0,
  val fadeOutMs: Long = 0,
  /** "Angleichen": even loudness (on by default). */
  val normalize: Boolean = true,
  /** "Rauschen weg". */
  val denoise: Boolean = false,
  /** "Stimme": semitones up or down. */
  val pitch: Int = 0,
) {
  /** The finished sound, at most [StickerSoundRules.MAX_DURATION_MS] long. */
  fun apply(source: FloatArray): FloatArray {
    val rate = SoundMath.RATE
    var s = SoundMath.cut(source, rate, startMs, endMs)
    if (denoise) s = SoundMath.denoise(s, rate)
    if (normalize) s = SoundMath.normalize(s)
    if (pitch != 0) s = SoundMath.shiftPitch(s, rate, pitch)
    if (padStartMs > 0) s = FloatArray((padStartMs * rate / 1000).toInt()) + s
    s = SoundMath.changeTempo(s, speed)
    if (reverse) s = SoundMath.direction(s, "reverse")
    if (bounce) s = SoundMath.direction(s, "pingpong")
    if (volume != 100) s = SoundMath.gain(s, volume)
    s = SoundMath.limit(s)
    val maxSamples = (StickerSoundRules.MAX_DURATION_MS * rate / 1000).toInt()
    if (s.size > maxSamples) s = s.copyOf(maxSamples)
    // A short fade always, so the loop does not click; longer when asked.
    return SoundMath.fades(s, rate, maxOf(fadeInMs, 5), maxOf(fadeOutMs, 15))
  }
}
