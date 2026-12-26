package com.frieb.wasticker.packs

/**
 * What a screen reader says for a sticker in WhatsApp (`sticker_accessibility_text`): the words on the
 * sticker in quotes, then its emojis, which every reader names in its own language. Pure, unit tested.
 */
internal object StickerDescription {
  /** WhatsApp refuses packs with longer descriptions. */
  const val MAX_STATIC = 125
  const val MAX_ANIMATED = 255

  /** The words on a sticker as one line, as kept in the pack index; null when it has none. */
  fun textOf(texts: List<String>): String? = texts.joinToString(" ")
    .replace(Regex("\\s+"), " ")
    .trim()
    .let { cut(it, MAX_ANIMATED) }
    .ifEmpty { null }

  fun forWhatsApp(text: String?, emojis: List<String>, animated: Boolean): String {
    val limit = if (animated) MAX_ANIMATED else MAX_STATIC
    val tail = emojis.joinToString(" ")
    if (text.isNullOrBlank()) return cut(tail, limit)
    // Quotes and the space before the emojis take three characters.
    val room = limit - tail.length - 3
    if (room <= 0) return cut(tail, limit)
    return "„${cut(text, room)}“ $tail".trim()
  }

  /** At most [max] characters, never half an emoji. */
  private fun cut(s: String, max: Int): String {
    if (s.length <= max) return s
    val end = if (Character.isHighSurrogate(s[max - 1])) max - 1 else max
    return s.substring(0, end).trimEnd()
  }
}
