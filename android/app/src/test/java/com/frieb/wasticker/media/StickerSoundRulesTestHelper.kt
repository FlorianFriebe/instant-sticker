package com.frieb.wasticker.media

import com.frieb.wasticker.packs.StickerSoundRulesTest

/** The sound files StickerSoundRulesTest builds, for tests in this package. */
object StickerSoundRulesTestHelper {
  private val builder = StickerSoundRulesTest()

  fun m4a(
    seconds: Double,
    editList: Boolean = false,
  ) = builder.m4a(seconds, editList)
}
