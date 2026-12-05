package com.frieb.wasticker

import org.junit.Assert.assertTrue
import org.junit.Test

class StickerNoticesTest {

  @Test
  fun doneTextNamesThePack() {
    assertTrue(StickerNotices.doneText("Montag").contains("„Montag“"))
  }
}
