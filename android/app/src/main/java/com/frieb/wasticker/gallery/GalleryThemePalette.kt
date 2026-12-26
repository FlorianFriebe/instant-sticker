/** Semantic colour palette passed from React Native's active theme to the native gallery view. */
package com.frieb.wasticker.gallery

import android.graphics.Color
import com.facebook.react.bridge.ReadableMap

/** Parsed Android ARGB colours matching `useTheme().colors`. */
data class GalleryThemePalette(
  val bg: Int = Color.parseColor("#EAEAEA"),
  val thumb: Int = Color.parseColor("#D8D8D8"),
  val accent: Int = Color.parseColor("#FF6117"),
  val accentOn: Int = Color.parseColor("#252525"),
  val glass: Int = Color.parseColor("#CCFFFFFF"),
  val glassBorder: Int = Color.parseColor("#33000000"),
  val textPrimary: Int = Color.parseColor("#181818"),
  val mediaBadge: Int = Color.parseColor("#A6000000"),
  val mediaBadgeText: Int = Color.WHITE,
  val card: Int = Color.WHITE,
) {
  companion object {
    fun fromMap(map: ReadableMap?): GalleryThemePalette {
      if (map == null) return GalleryThemePalette()
      fun color(
        key: String,
        fallback: Int,
      ): Int {
        val raw = if (map.hasKey(key) && !map.isNull(key)) map.getString(key) else null
        return parseColorSafe(raw, fallback)
      }
      val d = GalleryThemePalette()
      return GalleryThemePalette(
        bg = color("bg", d.bg),
        thumb = color("thumb", d.thumb),
        accent = color("accent", d.accent),
        accentOn = color("accentOn", d.accentOn),
        glass = color("glass", d.glass),
        glassBorder = color("glassBorder", d.glassBorder),
        textPrimary = color("textPrimary", d.textPrimary),
        mediaBadge = color("mediaBadge", d.mediaBadge),
        mediaBadgeText = color("mediaBadgeText", d.mediaBadgeText),
        card = color("card", d.card),
      )
    }

    /** Parses `#RGB`, `#RRGGBB`, `#AARRGGBB`, `rgba(r,g,b,a)` or `rgb(r,g,b)` safely. */
    fun parseColorSafe(
      raw: String?,
      fallback: Int,
    ): Int {
      if (raw.isNullOrBlank()) return fallback
      val trimmed = raw.trim()
      if (trimmed.startsWith("#")) {
        return runCatching { Color.parseColor(trimmed) }.getOrDefault(fallback)
      }
      if (trimmed.startsWith("rgba(") || trimmed.startsWith("rgb(")) {
        val inner = trimmed.substringAfter("(").substringBeforeLast(")")
        val parts = inner.split(",").map { it.trim() }
        if (parts.size >= 3) {
          val r = parts[0].toFloatOrNull()?.toInt()?.coerceIn(0, 255) ?: return fallback
          val g = parts[1].toFloatOrNull()?.toInt()?.coerceIn(0, 255) ?: return fallback
          val b = parts[2].toFloatOrNull()?.toInt()?.coerceIn(0, 255) ?: return fallback
          val a =
            if (parts.size >= 4) {
              ((parts[3].toFloatOrNull() ?: 1f).coerceIn(0f, 1f) * 255f).toInt()
            } else {
              255
            }
          return Color.argb(a, r, g, b)
        }
      }
      return fallback
    }
  }
}
