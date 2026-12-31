package com.frieb.wasticker.widgets

import android.content.Context
import com.frieb.wasticker.capture.OverlayPrefs
import java.io.Serializable
import java.util.Locale

/**
 * Per-widget customization (theme, accent color, corner radius, opacity, quick action, and
 * slideshow/single-sticker showcase source and its transition) persisted in SharedPreferences.
 */
enum class WidgetTheme(val id: String, val label: String) {
  SYSTEM("system", "System"),
  ACCENT("accent", "Farbig"),
  DARK("dark", "Dunkel"),
  LIGHT("light", "Hell"),
  GLASS("glass", "Glas"),
  TRANSPARENT("transparent", "Rahmenlos");

  companion object {
    fun fromId(id: String?): WidgetTheme = when (id) {
      "orange" -> ACCENT
      else -> entries.firstOrNull { it.id == id } ?: SYSTEM
    }
  }
}

/** Colors of a widget. The first five are the app's own ("Farbe" in its settings), with the same ids and values. */
enum class WidgetAccent(val id: String, val label: String, val colorHex: String) {
  /** Whatever the app's color is right now; what a widget starts with. */
  APP("app", "Wie die App", "#FF6117"),
  ORANGE("orange", "Orange", "#FF6117"),
  PINK("pink", "Pink", "#F2559A"),
  NAVY("navy", "Nachtblau", "#22406B"),
  FOREST("forest", "Waldgrün", "#1F5141"),
  GRAPHITE("graphite", "Graphit", "#3A3D42"),
  CORAL("coral", "Koralle", "#FF3B5C"),
  GOLD("gold", "Gold", "#F59E0B"),
  EMERALD("emerald", "Smaragd", "#10B981"),
  OCEAN("ocean", "Ozean", "#2563EB"),
  VIOLET("violet", "Violett", "#8B5CF6");

  companion object {
    /** Every color one can pick itself. */
    val fixed: List<WidgetAccent> = entries - APP

    fun fromId(id: String?): WidgetAccent =
      entries.firstOrNull { it.id == id } ?: APP

    /** The app's color by its saved id ("colorWay"); orange when nothing or something unknown is saved. */
    fun ofApp(colorWay: String?): WidgetAccent = fixed.firstOrNull { it.id == colorWay } ?: ORANGE
  }
}

enum class WidgetCorner(val id: String, val label: String, val radiusDp: Float) {
  SHARP("sharp", "Eckig", 8f),
  SOFT("soft", "Weich", 16f),
  ROUND("round", "Rund", 26f),
  PILL("pill", "Vollrund", 38f);

  companion object {
    fun fromId(id: String?): WidgetCorner =
      entries.firstOrNull { it.id == id } ?: ROUND
  }
}

enum class WidgetOpacity(val id: String, val label: String, val alpha: Float) {
  SOLID("solid", "100%", 1f),
  HIGH("high", "85%", 0.85f),
  MEDIUM("medium", "65%", 0.65f),
  LOW("low", "35%", 0.35f),
  CLEAR("clear", "0%", 0f);

  companion object {
    fun fromId(id: String?): WidgetOpacity =
      entries.firstOrNull { it.id == id } ?: SOLID
  }
}

enum class WidgetAction(val id: String, val label: String) {
  CREATE("create", "Neuer Sticker"),
  PACKS("packs", "Packs öffnen"),
  MAGNET("magnet", "Sticker-Magnet");

  companion object {
    fun fromId(id: String?): WidgetAction =
      entries.firstOrNull { it.id == id } ?: CREATE
  }
}

enum class ShowcaseMode(val id: String, val label: String) {
  ALL("all", "Alle Sticker"),
  PACKS("packs", "Bestimmte Packs"),
  SINGLE("single", "Einzelner Sticker");

  companion object {
    fun fromId(id: String?): ShowcaseMode =
      entries.firstOrNull { it.id == id } ?: ALL
  }
}

enum class SlideshowInterval(val id: String, val label: String, val millis: Int) {
  FAST("fast", "2,5s", 2500),
  NORMAL("normal", "4,5s", 4500),
  CALM("calm", "8s", 8000),
  SLOW("slow", "15s", 15000);

  companion object {
    fun fromId(id: String?): SlideshowInterval =
      entries.firstOrNull { it.id == id } ?: NORMAL
  }
}

enum class ShowcaseTransition(val id: String, val label: String) {
  MAGNET("magnet", "Magnet"),
  STACK("stack", "Stapel");

  companion object {
    fun fromId(id: String?): ShowcaseTransition =
      entries.firstOrNull { it.id == id } ?: MAGNET
  }
}

enum class RecentWidgetView(val id: String, val label: String) {
  GRID("grid", "Raster"),
  SLIDESHOW("slideshow", "Stickerkarussell")
}

enum class StatsWidgetView(val id: String, val label: String) {
  OVERVIEW("overview", "Übersicht"),
  ACTIVITY("activity", "7-Tage-Aktivität"),
  PACKS("packs", "Pack-Füllstand")
}

data class Config(
  val theme: WidgetTheme = WidgetTheme.SYSTEM,
  val accent: WidgetAccent = WidgetAccent.APP,
  val corner: WidgetCorner = WidgetCorner.ROUND,
  val opacity: WidgetOpacity = WidgetOpacity.SOLID,
  val action: WidgetAction = WidgetAction.CREATE,
  val showcaseMode: ShowcaseMode = ShowcaseMode.ALL,
  val packIds: Set<String> = emptySet(),
  val singlePackId: String? = null,
  val singleFileName: String? = null,
  val interval: SlideshowInterval = SlideshowInterval.NORMAL,
  val showHeader: Boolean = true,
  val transition: ShowcaseTransition = ShowcaseTransition.MAGNET,
  val customAccentHex: String? = null,
  val cornerRadiusDp: Int? = null,
  val opacityPercent: Int? = null,
  val recentViews: Set<RecentWidgetView> = setOf(RecentWidgetView.GRID),
  val statsViews: Set<StatsWidgetView> = setOf(StatsWidgetView.OVERVIEW),
  val slideshowEnabled: Boolean = true,
  /** The app's color id when this was read; not saved with the widget. */
  val appColorWay: String? = null
) : Serializable {
  private val resolvedAccent: WidgetAccent
    get() = if (accent == WidgetAccent.APP) WidgetAccent.ofApp(appColorWay) else accent
  val accentHex: String get() = normalizeWidgetColor(customAccentHex) ?: resolvedAccent.colorHex
  val resolvedCornerDp: Float get() = cornerRadiusDp?.coerceIn(0, MAX_WIDGET_RADIUS_DP)?.toFloat() ?: corner.radiusDp
  val resolvedOpacity: Float get() = opacityPercent?.coerceIn(0, 100)?.let { it / 100f } ?: opacity.alpha
}

const val MAX_WIDGET_RADIUS_DP = 48

private val hexColor = Regex("[0-9a-fA-F]{6}")

/** Accepts an RGB hex code with or without a leading hash. */
fun normalizeWidgetColor(input: String?): String? = input?.trim()?.removePrefix("#")
  ?.takeIf(hexColor::matches)?.uppercase(Locale.ROOT)?.let { "#$it" }

object WidgetPrefs {
  /** App value that holds the app's color (`COLOR_WAY_KEY` in src/ThemeContext.tsx). */
  const val COLOR_WAY_KEY = "colorWay"
  private const val PREFS_NAME = "wa_widget_prefs"

  private fun key(widgetId: Int, field: String) = "widget_${widgetId}_$field"

  fun load(context: Context, widgetId: Int): Config {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val packIds = prefs.getStringSet(key(widgetId, "pack_ids"), null)
      ?.filter { it.isNotBlank() }
      ?.toSet()
      ?: prefs.getString(key(widgetId, "pack"), null)
        ?.takeIf { it.isNotBlank() }
        ?.let { setOf(it) }
      ?: emptySet()
    return Config(
      theme = WidgetTheme.fromId(prefs.getString(key(widgetId, "theme"), null)),
      accent = WidgetAccent.fromId(prefs.getString(key(widgetId, "accent"), null)),
      corner = WidgetCorner.fromId(prefs.getString(key(widgetId, "corner"), null)),
      opacity = WidgetOpacity.fromId(prefs.getString(key(widgetId, "opacity"), null)),
      action = WidgetAction.fromId(prefs.getString(key(widgetId, "action"), null)),
      showcaseMode = ShowcaseMode.fromId(prefs.getString(key(widgetId, "showcase_mode"), null)),
      packIds = packIds,
      singlePackId = prefs.getString(key(widgetId, "single_pack"), null)?.takeIf { it.isNotBlank() },
      singleFileName = prefs.getString(key(widgetId, "single_file"), null)?.takeIf { it.isNotBlank() },
      interval = SlideshowInterval.fromId(prefs.getString(key(widgetId, "interval"), null)),
      showHeader = prefs.getBoolean(key(widgetId, "show_header"), true),
      transition = ShowcaseTransition.fromId(prefs.getString(key(widgetId, "transition"), null)),
      customAccentHex = normalizeWidgetColor(prefs.getString(key(widgetId, "accent_hex"), null)),
      cornerRadiusDp = prefs.getInt(key(widgetId, "radius_dp"), -1).takeIf { it in 0..MAX_WIDGET_RADIUS_DP },
      opacityPercent = prefs.getInt(key(widgetId, "opacity_percent"), -1).takeIf { it in 0..100 },
      recentViews = readViews(RecentWidgetView.entries, prefs.getStringSet(key(widgetId, "recent_views"), null)) {
        it.id
      },
      statsViews = readViews(StatsWidgetView.entries, prefs.getStringSet(key(widgetId, "stats_views"), null)) { it.id },
      slideshowEnabled = prefs.getBoolean(key(widgetId, "slideshow_enabled"), true),
      appColorWay = OverlayPrefs.getAppValue(context, COLOR_WAY_KEY)
    )
  }

  private fun <T> readViews(values: List<T>, ids: Set<String>?, id: (T) -> String): Set<T> =
    values.filter { id(it) in ids.orEmpty() }.ifEmpty { listOf(values.first()) }.toSet()

  fun save(context: Context, widgetId: Int, config: Config) {
    val editor = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
    editor.putString(key(widgetId, "theme"), config.theme.id)
    editor.putString(key(widgetId, "accent"), config.accent.id)
    editor.putString(key(widgetId, "corner"), config.corner.id)
    editor.putString(key(widgetId, "opacity"), config.opacity.id)
    editor.putString(key(widgetId, "action"), config.action.id)
    editor.putString(key(widgetId, "showcase_mode"), config.showcaseMode.id)
    editor.putString(key(widgetId, "interval"), config.interval.id)
    editor.putBoolean(key(widgetId, "show_header"), config.showHeader)
    editor.putString(key(widgetId, "transition"), config.transition.id)
    editor.putString(key(widgetId, "accent_hex"), normalizeWidgetColor(config.customAccentHex))
    editor.putInt(key(widgetId, "radius_dp"), config.cornerRadiusDp?.coerceIn(0, MAX_WIDGET_RADIUS_DP) ?: -1)
    editor.putInt(key(widgetId, "opacity_percent"), config.opacityPercent?.coerceIn(0, 100) ?: -1)
    editor.putStringSet(key(widgetId, "recent_views"), config.recentViews.map { it.id }.toSet())
    editor.putStringSet(key(widgetId, "stats_views"), config.statsViews.map { it.id }.toSet())
    editor.putBoolean(key(widgetId, "slideshow_enabled"), config.slideshowEnabled)
    val cleanPacks = config.packIds.filter { it.isNotBlank() }.toSet()
    if (cleanPacks.isNotEmpty()) {
      editor.putStringSet(key(widgetId, "pack_ids"), cleanPacks)
    } else {
      editor.remove(key(widgetId, "pack_ids"))
    }
    val singlePack = config.singlePackId?.takeIf { it.isNotBlank() }
    val singleFile = config.singleFileName?.takeIf { it.isNotBlank() }
    if (singlePack != null && singleFile != null) {
      editor.putString(key(widgetId, "single_pack"), singlePack)
      editor.putString(key(widgetId, "single_file"), singleFile)
    } else {
      editor.remove(key(widgetId, "single_pack"))
      editor.remove(key(widgetId, "single_file"))
    }
    editor.remove(key(widgetId, "pack"))
    editor.apply()
  }

  /** Newest sticker the recent widget showed last time and which shift layout it used. */
  fun loadRecentShift(context: Context, widgetId: Int): RecentShift {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    return RecentShift(
      head = prefs.getString(key(widgetId, "recent_head"), null),
      variant = prefs.getInt(key(widgetId, "recent_variant"), 0)
    )
  }

  fun saveRecentShift(context: Context, widgetId: Int, shift: RecentShift) {
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
      .putString(key(widgetId, "recent_head"), shift.head)
      .putInt(key(widgetId, "recent_variant"), shift.variant)
      .apply()
  }

  fun delete(context: Context, widgetId: Int) {
    val fields = listOf(
      "theme",
      "accent",
      "corner",
      "opacity",
      "action",
      "pack",
      "pack_ids",
      "showcase_mode",
      "single_pack",
      "single_file",
      "interval",
      "show_header",
      "transition",
      "accent_hex",
      "radius_dp",
      "opacity_percent",
      "recent_views",
      "stats_views",
      "slideshow_enabled",
      "recent_head",
      "recent_variant"
    )
    val editor = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
    for (field in fields) editor.remove(key(widgetId, field))
    editor.apply()
  }
}
