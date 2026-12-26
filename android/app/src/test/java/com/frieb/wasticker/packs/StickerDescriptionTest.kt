package com.frieb.wasticker.packs

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class StickerDescriptionTest {
  @Test
  fun wordsComeBeforeTheEmojis() {
    assertEquals("„Bin unterwegs“ 😂 🔥", StickerDescription.forWhatsApp("Bin unterwegs", listOf("😂", "🔥"), false))
    assertEquals("😂", StickerDescription.forWhatsApp(null, listOf("😂"), false))
  }

  @Test
  fun severalTextsBecomeOneLine() {
    assertEquals("Oben Unten hier", StickerDescription.textOf(listOf("Oben\n", "", " Unten  hier")))
    assertNull(StickerDescription.textOf(listOf("", " \n")))
  }

  @Test
  fun staysWithinWhatsAppsLimits() {
    val long = "😀".repeat(200)
    val static = StickerDescription.forWhatsApp(long, listOf("😂"), false)
    val animated = StickerDescription.forWhatsApp(long, listOf("😂"), true)
    assertTrue(static.length in 120..StickerDescription.MAX_STATIC)
    assertTrue(animated.length in 250..StickerDescription.MAX_ANIMATED)
    assertTrue(static.endsWith("“ 😂"))
    // No half emoji before the closing quote.
    assertTrue(Character.isLowSurrogate(static[static.indexOf('“') - 1]))
  }
}
