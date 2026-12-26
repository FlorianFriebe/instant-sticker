package com.frieb.wasticker.packs

import org.junit.Assert.assertEquals
import org.junit.Test

/** Packs made by saving never take over the identifier or name of an earlier one. */
class QuickPacksTest {
  @Test
  fun identifierSkipsTakenOnes() {
    assertEquals("pack_gif_7", QuickPacks.id(true, 7) { false })
    assertEquals("pack_img_7_3", QuickPacks.id(false, 7) { it in setOf("pack_img_7", "pack_img_7_2") })
  }

  @Test
  fun nameIsTheFirstFreeNumber() {
    assertEquals("Schnell-GIFs", QuickPacks.name(true, setOf("Schnell-Sticker")))
    assertEquals("Schnell-GIFs #2", QuickPacks.name(true, setOf("Schnell-GIFs", "Schnell-GIFs #3")))
  }
}
