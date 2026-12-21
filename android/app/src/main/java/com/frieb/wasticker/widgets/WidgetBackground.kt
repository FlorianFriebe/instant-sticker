package com.frieb.wasticker.widgets

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Dynamic Canvas renderer for customizable widget cards (corner radius, theme, accent gradient,
 * opacity, subtle border, and optional active magnetic field glow).
 */
data class WidgetPalette(
  val primaryText: Int,
  val secondaryText: Int,
  val accent: Int,
  val accentDark: Int,
  val accentLight: Int,
  val onAccent: Int,
  val isLightSurface: Boolean,
  val chart: ChartPalette
)

object WidgetBackground {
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
    val resolved = resolveTheme(config.theme, isNight, defaultAccentSurface)
    val accent = Color.parseColor(config.accent.colorHex)
    val accentDark = Color.parseColor(config.accent.darkHex)
    val accentLight = Color.parseColor(config.accent.lightHex)

    return when (resolved) {
      WidgetTheme.ACCENT -> WidgetPalette(
        primaryText = Color.WHITE,
        secondaryText = Color.argb(230, 255, 255, 255),
        accent = accent,
        accentDark = accentDark,
        accentLight = accentLight,
        onAccent = Color.WHITE,
        isLightSurface = false,
        chart = ChartPalette(
          track = Color.argb(72, 255, 255, 255),
          accent = Color.WHITE,
          secondary = Color.argb(200, 255, 255, 255),
          textPrimary = Color.WHITE,
          textSecondary = Color.argb(230, 255, 255, 255)
        )
      )
      WidgetTheme.DARK -> WidgetPalette(
        primaryText = Color.parseColor("#F5F5F5"),
        secondaryText = Color.parseColor("#A8A8A8"),
        accent = accent,
        accentDark = accentDark,
        accentLight = accentLight,
        onAccent = Color.WHITE,
        isLightSurface = false,
        chart = ChartPalette(
          track = Color.parseColor("#333333"),
          accent = accent,
          secondary = accentLight,
          textPrimary = Color.parseColor("#F5F5F5"),
          textSecondary = Color.parseColor("#A8A8A8")
        )
      )
      WidgetTheme.GLASS, WidgetTheme.TRANSPARENT -> WidgetPalette(
        primaryText = Color.WHITE,
        secondaryText = Color.argb(215, 255, 255, 255),
        accent = accent,
        accentDark = accentDark,
        accentLight = accentLight,
        onAccent = Color.WHITE,
        isLightSurface = false,
        chart = ChartPalette(
          track = Color.argb(65, 255, 255, 255),
          accent = accent,
          secondary = accentLight,
          textPrimary = Color.WHITE,
          textSecondary = Color.argb(215, 255, 255, 255)
        )
      )
      else -> WidgetPalette(
        primaryText = Color.parseColor("#1D1D1D"),
        secondaryText = Color.parseColor("#575757"),
        accent = accent,
        accentDark = accentDark,
        accentLight = accentLight,
        onAccent = Color.WHITE,
        isLightSurface = true,
        chart = ChartPalette(
          track = Color.parseColor("#E6E6E6"),
          accent = accent,
          secondary = accentLight,
          textPrimary = Color.parseColor("#1D1D1D"),
          textSecondary = Color.parseColor("#575757")
        )
      )
    }
  }

  fun renderCard(
    widthPx: Int,
    heightPx: Int,
    density: Float,
    config: Config,
    isNight: Boolean,
    defaultAccentSurface: Boolean = false,
    magneticGlow: Boolean = false
  ): Bitmap {
    val w = widthPx.coerceAtLeast(16)
    val h = heightPx.coerceAtLeast(16)
    val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val resolved = resolveTheme(config.theme, isNight, defaultAccentSurface)
    val alphaFactor = if (resolved == WidgetTheme.TRANSPARENT) 0f else config.opacity.alpha
    if (alphaFactor <= 0.01f) return bitmap

    val canvas = Canvas(bitmap)
    val maxRadius = min(w, h) * 0.5f
    val radius = (config.corner.radiusDp * density).coerceIn(0f, maxRadius)
    val rect = RectF(0f, 0f, w.toFloat(), h.toFloat())
    val clipPath = Path().apply { addRoundRect(rect, radius, radius, Path.Direction.CW) }

    val save = canvas.save()
    canvas.clipPath(clipPath)

    val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
    val accent = Color.parseColor(config.accent.colorHex)
    val accentDark = Color.parseColor(config.accent.darkHex)
    val accentLight = Color.parseColor(config.accent.lightHex)

    when (resolved) {
      WidgetTheme.ACCENT -> {
        fillPaint.shader = LinearGradient(
          0f,
          0f,
          w.toFloat(),
          h.toFloat(),
          applyAlpha(accentLight, alphaFactor),
          applyAlpha(accentDark, alphaFactor),
          Shader.TileMode.CLAMP
        )
        canvas.drawRect(rect, fillPaint)
        // Rich core gradient overlay for bold depth
        fillPaint.shader = LinearGradient(
          w * 0.1f,
          0f,
          w * 0.9f,
          h.toFloat(),
          applyAlpha(accent, alphaFactor * 0.92f),
          applyAlpha(accentDark, alphaFactor * 0.96f),
          Shader.TileMode.CLAMP
        )
        canvas.drawRect(rect, fillPaint)
      }
      WidgetTheme.DARK -> {
        fillPaint.shader = LinearGradient(
          0f,
          0f,
          w.toFloat(),
          h.toFloat(),
          applyAlpha(Color.parseColor("#242424"), alphaFactor),
          applyAlpha(Color.parseColor("#141414"), alphaFactor),
          Shader.TileMode.CLAMP
        )
        canvas.drawRect(rect, fillPaint)
      }
      WidgetTheme.GLASS -> {
        fillPaint.shader = LinearGradient(
          0f,
          0f,
          w.toFloat(),
          h.toFloat(),
          applyAlpha(Color.argb(175, 28, 28, 32), alphaFactor),
          applyAlpha(Color.argb(135, 16, 16, 20), alphaFactor),
          Shader.TileMode.CLAMP
        )
        canvas.drawRect(rect, fillPaint)
      }
      else -> {
        fillPaint.color = applyAlpha(Color.parseColor("#FFFFFF"), alphaFactor)
        canvas.drawRect(rect, fillPaint)
      }
    }

    if (magneticGlow) {
      val glowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
        val glowCenter = if (resolved == WidgetTheme.ACCENT) Color.WHITE else accent
        shader = RadialGradient(
          w * 0.25f,
          h * 0.25f,
          min(w, h) * 0.95f,
          applyAlpha(glowCenter, alphaFactor * 0.28f),
          Color.TRANSPARENT,
          Shader.TileMode.CLAMP
        )
      }
      canvas.drawRect(rect, glowPaint)

      // Concentric magnetic field arcs
      val arcPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = (2.2f * density).coerceAtLeast(2f)
        color = applyAlpha(
          if (resolved == WidgetTheme.LIGHT) accent else Color.WHITE,
          alphaFactor * 0.16f
        )
      }
      val baseR = min(w, h) * 0.34f
      canvas.drawCircle(w * 0.85f, h * 0.18f, baseR, arcPaint)
      canvas.drawCircle(w * 0.85f, h * 0.18f, baseR * 1.45f, arcPaint)
    }

    canvas.restoreToCount(save)

    // Crisp inner hairline stroke for polish
    val strokeColor = when (resolved) {
      WidgetTheme.ACCENT -> applyAlpha(Color.WHITE, alphaFactor * 0.22f)
      WidgetTheme.GLASS -> applyAlpha(Color.WHITE, alphaFactor * 0.32f)
      WidgetTheme.DARK -> applyAlpha(Color.WHITE, alphaFactor * 0.12f)
      else -> applyAlpha(Color.BLACK, alphaFactor * 0.08f)
    }
    val strokeWidth = (1.25f * density).coerceAtLeast(1.5f)
    val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      this.strokeWidth = strokeWidth
      color = strokeColor
    }
    val inset = strokeWidth / 2f
    val borderRect = RectF(inset, inset, w - inset, h - inset)
    canvas.drawRoundRect(
      borderRect,
      (radius - inset).coerceAtLeast(0f),
      (radius - inset).coerceAtLeast(0f),
      borderPaint
    )

    return bitmap
  }

  private fun applyAlpha(color: Int, factor: Float): Int {
    val a = (Color.alpha(color) * factor.coerceIn(0f, 1f)).roundToInt().coerceIn(0, 255)
    return Color.argb(a, Color.red(color), Color.green(color), Color.blue(color))
  }
}
