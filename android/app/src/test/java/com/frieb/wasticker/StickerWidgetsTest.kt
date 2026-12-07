package com.frieb.wasticker

import com.frieb.wasticker.packs.StickerPackStore
import org.junit.Assert.assertEquals
import org.junit.Test

class StickerWidgetsTest {

  private fun entry(name: String, createdAt: Long, placeholder: Boolean = false) =
    StickerPackStore.StickerEntry(name, listOf("😂"), placeholder, 1000L, createdAt)

  private fun pack(id: String, vararg stickers: StickerPackStore.StickerEntry) =
    StickerPackStore.PackRecord(id, id, "p", "tray.png", false, 1L, false, stickers.toMutableList())

  @Test
  fun recentStickersAreNewestFirstAcrossPacksWithoutPlaceholders() {
    val packs = listOf(
      pack("a", entry("a1", 10), entry("a2", 50), entry("ph", 99, placeholder = true)),
      pack("b", entry("b1", 40), entry("b2", 30), entry("b3", 20))
    )
    val recent = StickerWidgets.recentStickers(packs)
    assertEquals(listOf("a2", "b1", "b2", "b3"), recent.map { it.second.fileName })
    assertEquals(listOf("a", "b", "b", "b"), recent.map { it.first })
  }

  @Test
  fun catchStatusTexts() {
    assertEquals("Aus", StickerWidgets.catchStatus(false, 5))
    assertEquals("An", StickerWidgets.catchStatus(true, 0))
    assertEquals("An · 3 neue", StickerWidgets.catchStatus(true, 3))
  }

  @Test
  fun catchSwitchSaysWhatATapDoes() {
    assertEquals("Einschalten", StickerWidgets.catchSwitchLabel(false))
    assertEquals("Ausschalten", StickerWidgets.catchSwitchLabel(true))
  }

  @Test
  fun stickerRequestNamesPackAndFile() {
    assertEquals("sticker:pack_img_1:sticker_2.webp", StickerWidgets.stickerRequest("pack_img_1", "sticker_2.webp"))
  }
}
