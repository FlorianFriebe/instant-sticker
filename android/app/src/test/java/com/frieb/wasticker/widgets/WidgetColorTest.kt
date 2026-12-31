package com.frieb.wasticker.widgets

import android.graphics.Color
import androidx.core.graphics.ColorUtils
import com.frieb.wasticker.capture.OverlayPrefs
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.GraphicsMode
import org.robolectric.annotation.Config as TestConfig

/** Each widget's own color, and the one it takes over from the app. */
@RunWith(RobolectricTestRunner::class)
@TestConfig(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class WidgetColorTest {
  private val context = RuntimeEnvironment.getApplication()

  @Test
  fun newWidgetFollowsTheAppUntilItGetsItsOwnColor() {
    assertEquals("#FF6117", WidgetPrefs.load(context, 1).accentHex)
    OverlayPrefs.setAppValue(context, WidgetPrefs.COLOR_WAY_KEY, "forest")
    assertEquals("#1F5141", WidgetPrefs.load(context, 1).accentHex)
    assertEquals("Wie die App", PlacedWidgets.colorName(WidgetPrefs.load(context, 1)))

    WidgetPrefs.save(context, 1, WidgetPrefs.load(context, 1).copy(accent = WidgetAccent.NAVY))
    OverlayPrefs.setAppValue(context, WidgetPrefs.COLOR_WAY_KEY, "pink")
    assertEquals("#22406B", WidgetPrefs.load(context, 1).accentHex)
    assertEquals("#F2559A", WidgetPrefs.load(context, 2).accentHex)
  }

  @Test
  fun unknownAppColorIsOrange() {
    assertEquals(WidgetAccent.ORANGE, WidgetAccent.ofApp("neon"))
    assertEquals(WidgetAccent.ORANGE, WidgetAccent.ofApp(null))
  }

  @Test
  fun coloredCardHasExactlyTheChosenColor() {
    for (accent in WidgetAccent.fixed) {
      val card = WidgetBackground.renderCard(
        100,
        100,
        1f,
        Config(accent = accent),
        isNight = false,
        defaultAccentSurface = true
      )
      assertEquals(accent.label, Color.parseColor(accent.colorHex), card.getPixel(50, 50))
    }
  }

  @Test
  fun onlyOrangeKeepsTheNeutralCard() {
    fun card(accent: WidgetAccent) =
      WidgetBackground.renderCard(100, 100, 1f, Config(accent = accent), isNight = false).getPixel(50, 50)
    assertEquals(Color.WHITE, card(WidgetAccent.ORANGE))
    assertNotEquals(Color.WHITE, card(WidgetAccent.NAVY))
  }

  @Test
  fun textAndButtonsStayReadableInEveryColor() {
    for (accent in WidgetAccent.fixed) {
      for (theme in listOf(WidgetTheme.LIGHT, WidgetTheme.DARK, WidgetTheme.ACCENT)) {
        val config = Config(theme = theme, accent = accent)
        val palette = WidgetBackground.resolvePalette(config, isNight = false)
        val card = WidgetBackground.renderCard(100, 100, 1f, config, isNight = false).getPixel(50, 50)
        val button = ColorUtils.compositeColors(palette.button, card)
        val name = "${accent.label} ${theme.label}"
        assertTrue("$name text", ColorUtils.calculateContrast(palette.primaryText, card) >= 4.5)
        assertTrue("$name button", ColorUtils.calculateContrast(palette.onButton, button) >= 3.0)
        assertTrue("$name chart", ColorUtils.calculateContrast(palette.chart.accent, card) >= 2.0)
      }
    }
  }
}
