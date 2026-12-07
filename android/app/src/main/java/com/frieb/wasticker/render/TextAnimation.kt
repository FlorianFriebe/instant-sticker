package com.frieb.wasticker.render

import kotlin.math.PI
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.sin

/**
 * "Text → Effekt": how a meme text moves over one loop of the sticker.
 * [progress] runs from 0 (first frame) to just under 1 (last frame).
 */
object TextAnimation {
  const val NONE = "none"
  const val FADE = "fade"
  const val WIGGLE = "wiggle"
  const val PULSE = "pulse"
  const val WORDS = "words"

  /** A photo with an animated text becomes an animated sticker of this many frames. */
  const val STILL_FRAMES = 20
  const val STILL_FRAME_MS = 100

  private const val FADE_PART = 0.4f
  private const val WORDS_PART = 0.7f
  private const val WIGGLE_DEG = 8f
  private const val PULSE_GROW = 0.12f
  private const val BEATS = 2

  /** Look of a text at one moment: opacity 0..1, extra rotation, scale, share of words shown. */
  data class Effect(val alpha: Float = 1f, val rotation: Float = 0f, val scale: Float = 1f, val words: Float = 1f)

  fun normalize(anim: String?): String = when (anim) {
    FADE, WIGGLE, PULSE, WORDS -> anim
    else -> NONE
  }

  fun isAnimated(anim: String): Boolean = normalize(anim) != NONE

  fun effect(anim: String, progress: Float): Effect {
    val t = progress.coerceIn(0f, 1f)
    val wave = (2.0 * PI * BEATS * t).toFloat()
    return when (normalize(anim)) {
      FADE -> Effect(alpha = (t / FADE_PART).coerceAtMost(1f))
      WIGGLE -> Effect(rotation = sin(wave) * WIGGLE_DEG)
      PULSE -> Effect(scale = 1f + PULSE_GROW * (0.5f - 0.5f * cos(wave)))
      WORDS -> Effect(words = (t / WORDS_PART).coerceAtMost(1f))
      else -> Effect()
    }
  }

  /**
   * The laid-out [lines] cut to the first [share] of their words (at least one word),
   * so the text appears word by word.
   */
  fun visibleLines(lines: List<String>, share: Float): List<String> {
    if (share >= 1f) return lines
    val words = lines.map { line -> line.split(' ').filter { it.isNotEmpty() } }
    val total = words.sumOf { it.size }
    var left = ceil(total * share.coerceIn(0f, 1f)).toInt().coerceAtLeast(1)
    return words.map { lineWords ->
      val take = minOf(left, lineWords.size)
      left -= take
      lineWords.take(take).joinToString(" ")
    }
  }
}
