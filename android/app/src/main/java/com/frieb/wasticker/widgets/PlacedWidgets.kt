/** The widgets on the home screen, for the app's settings: which ones there are, their color, and opening their page. */
package com.frieb.wasticker.widgets

import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import com.frieb.wasticker.WidgetConfigActivity

/** One widget on the home screen. [colorName] is what the settings show, e.g. "Wie die App". */
data class PlacedWidget(val id: Int, val name: String, val colorHex: String, val colorName: String)

object PlacedWidgets {
  fun list(context: Context): List<PlacedWidget> {
    val manager = AppWidgetManager.getInstance(context)
    return manager.installedProviders
      .filter { it.provider.packageName == context.packageName }
      .flatMap { info ->
        val name = info.loadLabel(context.packageManager)
        manager.getAppWidgetIds(info.provider).map { id ->
          val config = WidgetPrefs.load(context, id)
          PlacedWidget(id, name, config.accentHex, colorName(config))
        }
      }
  }

  fun colorName(config: Config): String = if (config.customAccentHex != null) "Eigene Farbe" else config.accent.label

  /** The page "Widget anpassen" of one placed widget. */
  fun settingsIntent(context: Context, widgetId: Int): Intent =
    Intent(context, WidgetConfigActivity::class.java)
      .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
}
