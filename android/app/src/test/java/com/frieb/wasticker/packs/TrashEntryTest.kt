package com.frieb.wasticker.packs

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class TrashEntryTest {
  private val day = 24L * 60 * 60 * 1000

  @Test
  fun roundTripKeepsEverything() {
    val e = TrashEntry("sticker_1", TrashEntry.Kind.STICKER, "p1", "Katzen", true, 1000L, "a.webp", listOf("😂", "🔥"))
      .copy(text = "Montag")
    assertEquals(e, TrashEntry.parse(e.toJson()))
    val p = TrashEntry("pack_1", TrashEntry.Kind.PACK, "p1", "Katzen", false, 5L, stickerCount = 12)
    assertEquals(p, TrashEntry.parse(p.toJson()))
  }

  @Test
  fun brokenJsonIsNull() {
    assertNull(TrashEntry.parse("{kaputt"))
  }

  @Test
  fun keepsThirtyDays() {
    val e = TrashEntry("x", TrashEntry.Kind.PACK, "p", "P", false, 0L)
    assertEquals(30, e.daysLeft(0L))
    assertEquals(29, e.daysLeft(day))
    assertFalse(e.expired(30 * day - 1))
    assertTrue(e.expired(30 * day))
    assertEquals(0, e.daysLeft(40 * day))
  }
}
