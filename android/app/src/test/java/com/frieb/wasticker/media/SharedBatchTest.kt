package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Test

class SharedBatchTest {

  @Test
  fun keepsOrderAndDropsDuplicates() {
    assertEquals(listOf("a", "b", "c"), SharedBatch.limit(listOf("a", "b", "a", "c")))
  }

  @Test
  fun capsTheCount() {
    val many = (1..50).map { "u$it" }
    assertEquals(SharedBatch.MAX_ITEMS, SharedBatch.limit(many).size)
    assertEquals("u1", SharedBatch.limit(many).first())
  }
}
