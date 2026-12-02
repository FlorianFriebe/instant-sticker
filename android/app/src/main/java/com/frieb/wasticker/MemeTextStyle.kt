package com.frieb.wasticker

/**
 * Look of the meme text, independent of Android so it can be unit tested.
 * Colours are ARGB ints. [outlineRatio] is the stroke width relative to the text size (0 = no outline).
 */
data class MemeTextStyle(
  val font: String = FONT_MEME,
  val color: Int = WHITE,
  val outlineColor: Int = BLACK,
  val outlineRatio: Float = OUTLINE_THICK,
  val bold: Boolean = true,
  val italic: Boolean = false,
  val underline: Boolean = false,
  val strike: Boolean = false,
  val caps: Boolean = true
) {
  fun displayText(raw: String): String = if (caps) raw.uppercase() else raw

  companion object {
    const val FONT_MEME = "meme"
    const val FONT_CLEAN = "klar"
    const val FONT_SERIF = "serif"
    const val FONT_HAND = "hand"
    val FONTS = setOf(FONT_MEME, FONT_CLEAN, FONT_SERIF, FONT_HAND)

    const val WHITE = 0xFFFFFFFF.toInt()
    const val BLACK = 0xFF000000.toInt()

    const val OUTLINE_THIN = 0.08f
    const val OUTLINE_MEDIUM = 0.12f
    const val OUTLINE_THICK = 0.16f

    fun normalizeFont(font: String?): String = if (font != null && font in FONTS) font else FONT_MEME

    /** Outline level from the UI ("none", "thin", "medium", "thick") to a stroke ratio. */
    fun outlineRatioFor(level: String?): Float = when (level) {
      "none" -> 0f
      "thin" -> OUTLINE_THIN
      "medium" -> OUTLINE_MEDIUM
      else -> OUTLINE_THICK
    }
  }
}

/**
 * Free box of one meme text: centre ([x], [y]) and size ([w], [h]) as fractions of the sticker
 * image (0..1). The text is wrapped at the box width and sized to fill the box.
 */
data class MemeTextBox(val x: Float, val y: Float, val w: Float, val h: Float) {
  fun clamped(): MemeTextBox = MemeTextBox(
    x = x.coerceIn(0f, 1f),
    y = y.coerceIn(0f, 1f),
    w = w.coerceIn(MIN_SIZE, MAX_SIZE),
    h = h.coerceIn(MIN_SIZE, MAX_SIZE)
  )

  companion object {
    const val MIN_SIZE = 0.06f
    /** Boxes may be larger than the sticker; whatever lies outside is cut off. */
    const val MAX_SIZE = 3f

    /** Line height relative to the text size; the preview uses the same factor. */
    const val LINE_HEIGHT = 1.12f

    /**
     * Baseline of the first line so that a block of [lineCount] lines is vertically centred on
     * [centerY]. Uses 0.8 × text size as the cap height above the baseline.
     */
    fun firstBaseline(centerY: Float, lineCount: Int, textSize: Float, lineHeight: Float): Float {
      val blockHeight = lineHeight * (lineCount.coerceAtLeast(1) - 1) + textSize
      return centerY - blockHeight / 2f + textSize * 0.8f
    }
  }
}

/**
 * One text on the sticker with its own look and box. [text] may contain line breaks.
 * With [stretch] the text is distorted: it is laid out (wrapped and sized) in a box of the frozen
 * size [stretch] and then scaled to [box], so width and height can be pulled apart.
 * The whole text is then turned by [rotation].
 */
data class MemeTextItem(
  val text: String,
  val style: MemeTextStyle,
  val box: MemeTextBox,
  val stretch: TextStretch? = null,
  /** Clockwise rotation in degrees around the box centre. */
  val rotation: Float = 0f
) {
  /** Width and height the text is laid out in (fractions of the image). */
  fun layoutSize(): TextStretch {
    val b = box.clamped()
    val s = stretch ?: return TextStretch(b.w, b.h)
    return TextStretch(
      s.w.coerceIn(MemeTextBox.MIN_SIZE, MemeTextBox.MAX_SIZE),
      s.h.coerceIn(MemeTextBox.MIN_SIZE, MemeTextBox.MAX_SIZE)
    )
  }

  /** Horizontal and vertical scale from the layout box to the shown box (1, 1 when not distorted). */
  fun stretchScale(): TextStretch {
    val b = box.clamped()
    val l = layoutSize()
    return TextStretch(b.w / l.w, b.h / l.h)
  }
}

/** A width and height as fractions of the image (or a pair of scale factors). */
data class TextStretch(val w: Float, val h: Float)

/** Parses "#RRGGBB" or "#AARRGGBB" into an ARGB int; anything else returns [fallback]. */
object StickerColors {
  fun parseHex(value: String?, fallback: Int): Int {
    if (value == null) return fallback
    val hex = value.trim().removePrefix("#")
    if (hex.length != 6 && hex.length != 8) return fallback
    if (!hex.all { it.isDigit() || it.lowercaseChar() in 'a'..'f' }) return fallback
    val parsed = hex.toLong(16)
    return if (hex.length == 6) (0xFF000000L or parsed).toInt() else parsed.toInt()
  }
}
