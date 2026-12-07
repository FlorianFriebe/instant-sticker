package com.frieb.wasticker

import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.orderedEntries
import org.junit.Assert.assertEquals
import org.junit.Test

class StickerOrderTest {

  private data class E(val name: String, val ph: Boolean = false)

  private fun order(entries: List<E>, names: List<String>) =
    StickerPackStore.orderedEntries(entries, names, { it.name }, { it.ph }).map { it.name }

  @Test
  fun followsTheGivenOrderWithPlaceholdersLast() {
    val entries = listOf(E("a"), E("p1", true), E("b"), E("c"))
    assertEquals(listOf("c", "a", "b", "p1"), order(entries, listOf("c", "a", "b")))
  }

  @Test
  fun keepsMissingOnesAndIgnoresUnknown() {
    val entries = listOf(E("a"), E("b"), E("c"))
    assertEquals(listOf("b", "a", "c"), order(entries, listOf("b", "x", "b")))
  }
}
