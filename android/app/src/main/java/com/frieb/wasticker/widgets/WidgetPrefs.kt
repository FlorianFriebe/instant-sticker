package com.frieb.wasticker.widgets

import android.content.Context

/** Per-widget configuration (theme, primary action, optional pinned pack) stored in SharedPreferences. */
enum class WidgetTheme(val id: String, val label: String) {
  SYSTEM("system", "System"),
  ORANGE("orange", "Orange"),
  DARK("dark", "Dunkel"),
  LIGHT("light", "Hell"),
  GLASS("glass", "Glas");

  companion object {
    fun fromId(id: String?): WidgetTheme =
      entries.firstOrNull { it.id == id } ?: SYSTEM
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

data class Config(
  val theme: WidgetTheme = WidgetTheme.SYSTEM,
  val action: WidgetAction = WidgetAction.CREATE,
  val packId: String? = null
)

object WidgetPrefs {
  private const val PREFS_NAME = "wa_widget_prefs"

  private fun themeKey(widgetId: Int) = "widget_${widgetId}_theme"
  private fun actionKey(widgetId: Int) = "widget_${widgetId}_action"
  private fun packKey(widgetId: Int) = "widget_${widgetId}_pack"

  fun load(context: Context, widgetId: Int): Config {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val theme = WidgetTheme.fromId(prefs.getString(themeKey(widgetId), null))
    val action = WidgetAction.fromId(prefs.getString(actionKey(widgetId), null))
    val packId = prefs.getString(packKey(widgetId), null)?.takeIf { it.isNotBlank() }
    return Config(theme = theme, action = action, packId = packId)
  }

  fun save(context: Context, widgetId: Int, config: Config) {
    val editor = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
    editor.putString(themeKey(widgetId), config.theme.id)
    editor.putString(actionKey(widgetId), config.action.id)
    val packId = config.packId?.takeIf { it.isNotBlank() }
    if (packId != null) {
      editor.putString(packKey(widgetId), packId)
    } else {
      editor.remove(packKey(widgetId))
    }
    editor.apply()
  }

  fun delete(context: Context, widgetId: Int) {
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
      .remove(themeKey(widgetId))
      .remove(actionKey(widgetId))
      .remove(packKey(widgetId))
      .apply()
  }
}
