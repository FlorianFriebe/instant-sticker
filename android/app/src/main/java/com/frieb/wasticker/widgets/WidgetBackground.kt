package com.frieb.wasticker.widgets

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import androidx.core.graphics.ColorUtils
import kotlin.math.min
import kotlin.math.roundToInt

/** Resolves widget colors and draws a flat, individually rounded card at the selected opacity. */
data class WidgetPalette(
  val primaryText: Int,
  val secondaryText: Int,
  val accent: Int,
  val accentDark: Int,
  val accentLight: Int,
  val onAccent: Int,
  /** Filled buttons on the card, and what stands on them. */
  val button: Int,
  val onButton: Int,
  val isLightSurface: Boolean,
  val chart: ChartPalette
)

object WidgetBackground {
  private val dark = Color.parseColor("#252525")
  private val light = Color.WHITE
  private val brandOrange = Color.parseColor(WidgetAccent.ORANGE.colorHex)
  private const val SURFACE_TINT = 0.12f

  fun resolveTheme(
    theme: WidgetTheme,
    isNight: Boolean,
    defaultAccentSurface: Boolean = false
  ): WidgetTheme = if (theme == WidgetTheme.SYSTEM) {
    when {
      defaultAccentSurface -> WidgetTheme.ACCENT
      isNight -> WidgetTheme.DARK
      else -> WidgetTheme.LIGHT
    }
  } else {
    theme
  }

  fun resolvePalette(
    config: Config,
    isNight: Boolean,
    defaultAccentSurface: Boolean = false
  ): WidgetPalette {
    val theme = resolveTheme(config.theme, isNight, defaultAccentSurface)
    val accent = Color.parseColor(config.accentHex)
    val accentDark = ColorUtils.blendARGB(accent, Color.BLACK, 0.26f)
    val accentLight = ColorUtils.blendARGB(accent, Color.WHITE, 0.45f)
    val onAccent = onAccent(accent)
    val isLight = theme == WidgetTheme.LIGHT || (theme == WidgetTheme.ACCENT && onAccent == Color.BLACK)
    val primary = when (theme) {
      WidgetTheme.ACCENT -> onAccent
      WidgetTheme.LIGHT -> dark
      else -> light
    }
    val surface = surfaceColor(theme, accent)
    val secondary = ColorUtils.blendARGB(primary, ColorUtils.setAlphaComponent(surface, 255), 0.18f)
    val chartAccent = when {
      theme == WidgetTheme.ACCENT -> primary
      contrast(accent, ColorUtils.setAlphaComponent(surface, 255)) < 3.0 -> if (isLight) accentDark else accentLight
      else -> accent
    }
    val chartSecondary = ColorUtils.blendARGB(chartAccent, primary, 0.35f)
    val chartTrack = ColorUtils.setAlphaComponent(primary, 54)
    return WidgetPalette(
      primary,
      secondary,
      accent,
      accentDark,
      accentLight,
      onAccent,
      if (theme == WidgetTheme.ACCENT) ColorUtils.setAlphaComponent(onAccent, 40) else accent,
      onAccent,
      isLight,
      ChartPalette(chartTrack, chartAccent, chartSecondary, primary, secondary)
    )
  }

  fun renderCard(
    widthPx: Int,
    heightPx: Int,
    density: Float,
    config: Config,
    isNight: Boolean,
    defaultAccentSurface: Boolean = false
  ): Bitmap {
    val w = widthPx.coerceAtLeast(16)
    val h = heightPx.coerceAtLeast(16)
    val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val theme = resolveTheme(config.theme, isNight, defaultAccentSurface)
    val surface = surfaceColor(theme, Color.parseColor(config.accentHex))
    val alpha = (Color.alpha(surface) * config.resolvedOpacity).roundToInt().coerceIn(0, 255)
    if (alpha == 0) return bitmap

    val radius = (config.resolvedCornerDp * density).coerceIn(0f, min(w, h) / 2f)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = ColorUtils.setAlphaComponent(surface, alpha) }
    Canvas(bitmap).drawRoundRect(RectF(0f, 0f, w.toFloat(), h.toFloat()), radius, radius, paint)
    return bitmap
  }

  /** Black or white, whichever reads better on [accent]. */
  fun onAccent(accent: Int): Int =
    if (contrast(Color.BLACK, accent) >= contrast(Color.WHITE, accent)) Color.BLACK else Color.WHITE

  /** Tone on tone like the app: a hint of the color in the card; orange keeps the neutral one. */
  private fun tinted(surface: Int, accent: Int): Int =
    if (accent == brandOrange) surface else ColorUtils.blendARGB(surface, accent, SURFACE_TINT)

  private fun surfaceColor(theme: WidgetTheme, accent: Int): Int = when (theme) {
    WidgetTheme.ACCENT -> accent
    WidgetTheme.GLASS -> ColorUtils.setAlphaComponent(tinted(dark, accent), 184)
    WidgetTheme.TRANSPARENT -> Color.TRANSPARENT
    WidgetTheme.DARK -> tinted(dark, accent)
    else -> tinted(light, accent)
  }

  private fun contrast(foreground: Int, background: Int): Double =
    ColorUtils.calculateContrast(foreground, background)
}
