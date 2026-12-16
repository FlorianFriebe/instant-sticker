package com.frieb.wasticker.system

import org.junit.Assert.assertEquals
import org.junit.Test

class EmojiGlyphsTest {
  @Test
  fun returnsOnlyTheEmojisTheFontCannotDraw() {
    val known = setOf("😀", "👍")
    val missing = EmojiGlyphs.missing(listOf("😀", "🫨", "👍", "🪿")) { it in known }
    assertEquals(listOf("🫨", "🪿"), missing)
  }

  @Test
  fun ignoresEmptyEntries() {
    assertEquals(emptyList<String>(), EmojiGlyphs.missing(listOf("", "😀")) { true })
  }
}
