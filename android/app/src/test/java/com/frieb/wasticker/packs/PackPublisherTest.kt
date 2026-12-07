package com.frieb.wasticker.packs

import org.junit.Assert.assertEquals
import org.junit.Test

class PackPublisherTest {
  @Test
  fun savedNameWins() {
    assertEquals("Flo", PackPublisher.resolve("  Flo ", "Instant Sticker"))
  }

  @Test
  fun emptyOrMissingKeepsStored() {
    assertEquals("Instant Sticker", PackPublisher.resolve(null, "Instant Sticker"))
    assertEquals("Instant Sticker", PackPublisher.resolve("   ", "Instant Sticker"))
  }

  @Test
  fun longNamesAreCut() {
    val long = "x".repeat(200)
    assertEquals(PackPublisher.MAX_LENGTH, PackPublisher.resolve(long, "a").length)
  }
}
