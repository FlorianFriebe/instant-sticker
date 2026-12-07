package com.frieb.wasticker.media

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class NewStickerSourcesTest {

  @Test
  fun acceptsImagesAndVideos() {
    assertTrue(NewStickerSources.isEditableMime("image/png"))
    assertTrue(NewStickerSources.isEditableMime("IMAGE/GIF"))
    assertTrue(NewStickerSources.isEditableMime("video/mp4"))
  }

  @Test
  fun rejectsTextAndNothing() {
    assertFalse(NewStickerSources.isEditableMime("text/plain"))
    assertFalse(NewStickerSources.isEditableMime(null))
  }
}
