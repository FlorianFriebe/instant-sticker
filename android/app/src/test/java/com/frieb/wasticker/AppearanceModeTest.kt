package com.frieb.wasticker

import com.frieb.wasticker.capture.OverlayPrefs
import org.junit.Assert.assertEquals
import org.junit.Test

class AppearanceModeTest {
  @Test
  fun keepsKnownModes() {
    assertEquals("system", OverlayPrefs.normalizeAppearanceMode("system"))
    assertEquals("light", OverlayPrefs.normalizeAppearanceMode("light"))
    assertEquals("dark", OverlayPrefs.normalizeAppearanceMode("dark"))
  }

  @Test
  fun fallsBackToSystem() {
    assertEquals("system", OverlayPrefs.normalizeAppearanceMode(null))
    assertEquals("system", OverlayPrefs.normalizeAppearanceMode(""))
    assertEquals("system", OverlayPrefs.normalizeAppearanceMode("Dark"))
  }
}
