/** A cancelled touch reaches every view that asked for it, and none that left. */
package com.frieb.wasticker.system

import org.junit.Assert.assertEquals
import org.junit.Test

class TouchCancelsTest {
  @Test
  fun `only current listeners hear a cancelled touch, even when one leaves meanwhile`() {
    val heard = mutableListOf<String>()
    lateinit var leaves: () -> Unit
    leaves = {
      heard.add("leaves")
      TouchCancels.remove(leaves)
    }
    val stays = {
      heard.add("stays")
      Unit
    }
    TouchCancels.add(leaves)
    TouchCancels.add(stays)
    TouchCancels.send()
    TouchCancels.send()
    TouchCancels.remove(stays)
    TouchCancels.send()
    assertEquals(listOf("leaves", "stays", "stays"), heard)
  }
}
