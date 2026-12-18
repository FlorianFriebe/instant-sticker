package com.frieb.wasticker.packs

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** Only an unacknowledged, old WhatsApp version needs a sound warning. */
class StickerSoundWarningTest {
  @Test
  fun warnsOnlyForOldUnseenVersions() {
    assertTrue(StickerSoundWarning.shouldWarn("2.26.48.9", false))
    assertFalse(StickerSoundWarning.shouldWarn("2.26.48.9", true))
    assertFalse(StickerSoundWarning.shouldWarn("2.26.48.10", false))
    assertFalse(StickerSoundWarning.shouldWarn("2.26.49.1", false))
    assertFalse(StickerSoundWarning.shouldWarn(null, false))
    assertFalse(StickerSoundWarning.shouldWarn("", false))
  }

  @Test
  fun warnsOnlyForUnseenBusinessVersionWithoutConsumerApp() {
    assertTrue(StickerSoundWarning.shouldWarnBusiness(false, "2.26.48.77", false))
    assertFalse(StickerSoundWarning.shouldWarnBusiness(false, "2.26.48.77", true))
    assertFalse(StickerSoundWarning.shouldWarnBusiness(true, "2.26.48.77", false))
    assertFalse(StickerSoundWarning.shouldWarnBusiness(false, null, false))
  }
}
