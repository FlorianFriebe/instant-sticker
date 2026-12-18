package com.frieb.wasticker.packs

import org.junit.Assert.assertEquals
import org.junit.Test

/** Picture looping at variable WebP frame durations, independent of the Android codecs. */
class StickerVideoShareTest {
  @Test
  fun loopsPictureUntilSoundEnds() {
    val durations = listOf(100, 250, 50)
    assertEquals(0, StickerVideoShare.frameAt(durations, 0))
    assertEquals(1, StickerVideoShare.frameAt(durations, 100))
    assertEquals(2, StickerVideoShare.frameAt(durations, 399))
    assertEquals(0, StickerVideoShare.frameAt(durations, 400))
    assertEquals(1, StickerVideoShare.frameAt(durations, 550))
  }
}
