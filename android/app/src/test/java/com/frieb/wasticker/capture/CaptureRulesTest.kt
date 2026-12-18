package com.frieb.wasticker.capture

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class CaptureRulesTest {

  @Test
  fun readsAppFromSamsungNames() {
    assertEquals("Instagram", CaptureRules.appFromName("Screenshot_20251205-011234_Instagram.jpg"))
    assertEquals("YouTube", CaptureRules.appFromName("Screen_Recording_20251205-011234_YouTube.mp4"))
  }

  @Test
  fun readsAppFromPackageNames() {
    assertEquals("TikTok", CaptureRules.appFromName("Screenshot_2025-12-05-01-12-34-123_com.zhiliaoapp.musically.jpg"))
    assertEquals("Foo", CaptureRules.appFromName("Screenshot_2025-12-05-01-12-34-123_com.example.foo.jpg"))
  }

  @Test
  fun noAppInPlainNames() {
    assertNull(CaptureRules.appFromName("Screenshot_20251205-011234.png"))
    assertNull(CaptureRules.appFromName("screenshot.png"))
  }

  @Test
  fun onlyChosenAppsPass() {
    val rules = CaptureRules.parse("""{"onlyApps":true,"apps":["Instagram"],"express":true}""")
    assertTrue(rules.express)
    assertTrue(CaptureRules.allows(rules, "instagram"))
    assertFalse(CaptureRules.allows(rules, "WhatsApp"))
    assertFalse(CaptureRules.allows(rules, null))
    assertTrue(CaptureRules.allows(CaptureRules.Rules(), null))
  }

  @Test
  fun readsSoundPreferenceAndDefaultsToOn() {
    assertTrue(CaptureRules.parse(null).takeSound)
    assertTrue(CaptureRules.parse("{}").takeSound)
    assertTrue(CaptureRules.parse("""{"takeSound":true}""").takeSound)
    assertFalse(CaptureRules.parse("""{"takeSound":false}""").takeSound)
  }

  @Test
  fun storesSoundPreferenceAndOnlyAppliesItToMagnetVideo() {
    val context = RuntimeEnvironment.getApplication()
    val video = mapOf<String, Any>("kind" to "video")
    val image = mapOf<String, Any>("kind" to "static")
    try {
      OverlayPrefs.setAppValue(context, CaptureRules.RULES_KEY, """{"takeSound":false}""")
      assertFalse(CaptureRules.parse(OverlayPrefs.getAppValue(context, CaptureRules.RULES_KEY)).takeSound)
      assertEquals(false, CaptureRules.mediaForEditor(context, video)["defaultStickerSound"])
      assertEquals(image, CaptureRules.mediaForEditor(context, image))
      OverlayPrefs.setAppValue(context, CaptureRules.RULES_KEY, """{"takeSound":true}""")
      assertEquals(true, CaptureRules.mediaForEditor(context, video)["defaultStickerSound"])
    } finally {
      OverlayPrefs.setAppValue(context, CaptureRules.RULES_KEY, null)
    }
  }

  @Test
  fun seenAppsAreNewestFirstWithoutDuplicates() {
    val once = CaptureRules.addSeen(null, "TikTok")
    val twice = CaptureRules.addSeen(CaptureRules.addSeen(once, "Instagram"), "tiktok")
    assertEquals("""["tiktok","Instagram"]""", twice)
  }

  @Test
  fun appsFromNamesCountsAndSkipsNamesWithoutApp() {
    val names =
      listOf(
        "Screenshot_20251205-011234_Instagram.jpg",
        "Screenshot_20251205-011300_WhatsApp.jpg",
        "Screenshot_20251205-011400_Instagram.jpg",
        "Screenshot_20251205-011500.png",
      )
    assertEquals(listOf("Instagram", "WhatsApp"), CaptureRules.appsFromNames(names))
  }
}
