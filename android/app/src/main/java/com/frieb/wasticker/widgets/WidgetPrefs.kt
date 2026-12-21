package com.frieb.wasticker.widgets

import android.content.Context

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

enum class WidgetAccent(
  val id: String,
  val label: String,
  val colorHex: String,
  val darkHex: String,
  val lightHex: String
) {
  ORANGE("orange", "Orange", "#FF6117", "#D93E04", "#FF9A68"),
  CORAL("coral", "Koralle", "#FF3B5C", "#C81D3E", "#FF8599"),
  GOLD("gold", "Gold", "#F59E0B", "#C26D03", "#FCD34D"),
  EMERALD("emerald", "Smaragd", "#10B981", "#047857", "#6EE7B7"),
  OCEAN("ocean", "Ozean", "#2563EB", "#1D4ED8", "#93C5FD"),
  VIOLET("violet", "Violett", "#8B5CF6", "#6D28D9", "#C4B5FD"),
  PINK("pink", "Pink", "#EC4899", "#BE185D", "#F9A8D4"),
  GRAPHITE("graphite", "Graphit", "#262626", "#111111", "#737373");

  companion object {
    fun fromId(id: String?): WidgetAccent =
      entries.firstOrNull { it.id == id } ?: ORANGE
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

data class Config(
  val theme: WidgetTheme = WidgetTheme.SYSTEM,
  val accent: WidgetAccent = WidgetAccent.ORANGE,
  val corner: WidgetCorner = WidgetCorner.ROUND,
  val opacity: WidgetOpacity = WidgetOpacity.SOLID,
  val action: WidgetAction = WidgetAction.CREATE,
  val showcaseMode: ShowcaseMode = ShowcaseMode.ALL,
  val packIds: Set<String> = emptySet(),
  val singlePackId: String? = null,
  val singleFileName: String? = null,
  val interval: SlideshowInterval = SlideshowInterval.NORMAL,
  val showHeader: Boolean = true,
  val transition: ShowcaseTransition = ShowcaseTransition.MAGNET
)

object WidgetPrefs {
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
      transition = ShowcaseTransition.fromId(prefs.getString(key(widgetId, "transition"), null))
    )
  }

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
      "recent_head",
      "recent_variant"
    )
    val editor = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
    for (field in fields) editor.remove(key(widgetId, field))
    editor.apply()
  }
}
