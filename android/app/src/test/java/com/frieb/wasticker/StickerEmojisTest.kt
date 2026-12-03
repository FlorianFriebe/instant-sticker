package com.frieb.wasticker

import org.junit.Assert.assertEquals
import org.junit.Test

class StickerEmojisTest {

  @Test
  fun keepsUpToThreeDistinctEmojis() {
    assertEquals(listOf("😀", "🔥", "🎉"), StickerPackStore.cleanEmojis(listOf("😀", "🔥", "😀", "🎉", "❤️")))
  }

  @Test
  fun dropsBlanksAndFallsBackWhenEmpty() {
    assertEquals(listOf("🔥"), StickerPackStore.cleanEmojis(listOf(" ", "🔥 ")))
    assertEquals(listOf("😂"), StickerPackStore.cleanEmojis(emptyList()))
  }
}
