package com.frieb.wasticker.packs

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class BackupSettingsTest {
  @Test
  fun roundTripKeepsListedSettings() {
    val s =
      BackupSettings.Snapshot(
        js =
          mapOf(
            "myStyle" to """{"corner":12}""",
            "palette" to "[\"#FF6117\"]",
            "packs.publisher" to "Flo",
            "colorWay" to "navy",
          ),
        appearance = "dark",
        haptics = false,
        autoOpen = true,
      )
    assertEquals(s, BackupSettings.parse(BackupSettings.toJson(s)))
  }

  @Test
  fun phoneSpecificValuesStayOnThePhone() {
    val s = BackupSettings.Snapshot(
      mapOf("waSynced" to "{}", "update.dismissedCode" to "9", "palette" to "[]"),
      null,
      null,
      null
    )
    assertEquals(setOf("palette"), BackupSettings.parse(BackupSettings.toJson(s)).js.keys)
  }

  @Test
  fun foreignOrBrokenValuesAreLeftOut() {
    val parsed =
      BackupSettings.parse(
        """{"js": {"myStyle": 5, "evil": "x", "palette": "${"a".repeat(
          40_000
        )}"}, "appearance": "neon", "haptics": "ja"}""",
      )
    assertTrue(parsed.js.isEmpty())
    assertNull(parsed.appearance)
    assertNull(parsed.haptics)
    assertTrue(parsed.isEmpty)
    assertTrue(BackupSettings.parse("not json").isEmpty)
    assertFalse(BackupSettings.Snapshot(emptyMap(), "light", null, null).isEmpty)
  }
}
