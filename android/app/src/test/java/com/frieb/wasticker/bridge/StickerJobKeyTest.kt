package com.frieb.wasticker.bridge

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Test

class StickerJobKeyTest {

  private val look = mapOf(
    "uri" to "content://media/1",
    "cropX" to 0.1,
    "texts" to listOf(mapOf("text" to "Hallo", "size" to 3.0)),
  )

  @Test
  fun packAndEmojisDoNotChangeTheKey() {
    val save = look + mapOf("emojis" to listOf("😂"), "targetPackIdentifier" to "p1", "replaceFileName" to "a.webp")
    assertEquals(StickerJobKey.of(look), StickerJobKey.of(save))
  }

  @Test
  fun orderAndNumberTypeDoNotMatter() {
    val reordered = linkedMapOf<String, Any?>(
      "texts" to listOf(mapOf("size" to 3, "text" to "Hallo")),
      "cropX" to 0.1,
      "uri" to "content://media/1",
    )
    assertEquals(StickerJobKey.of(look), StickerJobKey.of(reordered))
  }

  @Test
  fun anyLookChangeGivesAnotherKey() {
    assertNotEquals(StickerJobKey.of(look), StickerJobKey.of(look + ("cropX" to 0.2)))
    val otherText = look + ("texts" to listOf(mapOf("text" to "Hallo!", "size" to 3.0)))
    assertNotEquals(StickerJobKey.of(look), StickerJobKey.of(otherText))
  }
}
