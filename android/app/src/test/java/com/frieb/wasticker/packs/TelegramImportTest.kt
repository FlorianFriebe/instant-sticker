package com.frieb.wasticker.packs

import org.junit.Assert.assertEquals
import org.junit.Test

class TelegramImportTest {

  @Test
  fun takesTheFirstEmojiOrASmiley() {
    assertEquals(
      listOf("😂", "🙂", "🔥"),
      TelegramImport.emojisFor(listOf(listOf("😂", "❤️"), emptyList(), listOf(" ", "🔥")))
    )
  }
}
