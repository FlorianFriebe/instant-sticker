package com.frieb.wasticker.system

import android.graphics.Paint

/**
 * Which emojis this phone cannot draw (its emoji font is older than the emoji list), so the
 * Sticker tab can hide them instead of showing an empty box.
 */
object EmojiGlyphs {
  /** The entries of [emojis] for which [canDraw] says no, in their order. */
  fun missing(
    emojis: List<String>,
    canDraw: (String) -> Boolean,
  ): List<String> = emojis.filter { it.isNotEmpty() && !canDraw(it) }

  /** [missing] with the system font: `Paint.hasGlyph` knows sequences (skin tones, ZWJ) too. */
  fun missingOnDevice(emojis: List<String>): List<String> {
    val paint = Paint()
    return missing(emojis) { paint.hasGlyph(it) }
  }
}
