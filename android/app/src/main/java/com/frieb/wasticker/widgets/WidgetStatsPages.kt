package com.frieb.wasticker.widgets

import android.content.Context
import android.graphics.Bitmap
import android.view.View
import android.widget.RemoteViews
import com.frieb.wasticker.R

/** Builds separately configurable widget pages for collection, activity and pack capacity. */
internal object WidgetStatsPages {
  fun render(
    context: Context,
    snapshot: WidgetStats.Snapshot,
    page: StatsWidgetView,
    widthDp: Int,
    heightDp: Int,
    palette: WidgetPalette
  ): RemoteViews {
    val views = RemoteViews(context.packageName, R.layout.widget_stats_page)
    val roomy = heightDp >= 96
    val showOverviewChart = roomy && widthDp >= 220
    val title: String
    val value: String
    val detail: String
    val graph: Bitmap?
    val graphDescription: String
    val activity = snapshot.dailyActivity.joinToString(", ") { "${it.label}: ${it.count}" }
    when (page) {
      StatsWidgetView.OVERVIEW -> {
        title = "Sticker-Statistik"
        value = "${WidgetMotion.shortNumber(snapshot.totalStickers)} Sticker"
        detail = if (snapshot.totalStickers == 0) {
          "Noch keine Sticker"
        } else {
          "${snapshot.staticCount} statisch · ${snapshot.animatedCount} animiert\n" +
            plural(snapshot.totalPacks, "Pack", "Packs") + " · ${snapshot.weekCount} in 7 Tagen"
        }
        graph = if (showOverviewChart) activityChart(snapshot, widthDp / 2, heightDp, palette) else null
        graphDescription = "Letzte 7 Tage: $activity"
      }
      StatsWidgetView.ACTIVITY -> {
        title = "Letzte 7 Tage"
        value = "${WidgetMotion.shortNumber(snapshot.weekCount)} Sticker"
        detail = "${snapshot.todayCount} heute · ${plural(snapshot.streakDays, "Tag", "Tage")} in Folge"
        graph = if (roomy) activityChart(snapshot, widthDp, heightDp, palette) else null
        graphDescription = activity
      }
      StatsWidgetView.PACKS -> {
        title = "Pack-Füllstand"
        value = plural(snapshot.totalPacks, "Pack", "Packs")
        val open = if (snapshot.pendingPacks > 0) " · ${snapshot.pendingPacks} offen" else ""
        detail = "${snapshot.totalStickers} / ${snapshot.totalCapacity} Plätze$open"
        graph = if (roomy && snapshot.topPacks.isNotEmpty()) {
          WidgetCharts.renderPackBars(
            snapshot.topPacks,
            ((widthDp - 28) * 2).coerceIn(200, 720),
            ((heightDp - 44) * 2).coerceIn(100, 360),
            palette.chart
          )
        } else {
          null
        }
        graphDescription = snapshot.topPacks.joinToString(", ") { "${it.name}: ${it.count} von ${it.capacity}" }
      }
    }
    views.setTextViewText(R.id.widget_page_title, title)
    views.setTextColor(R.id.widget_page_title, palette.secondaryText)
    views.setTextViewText(R.id.widget_page_value, value)
    views.setTextColor(R.id.widget_page_value, palette.primaryText)
    views.setTextViewText(R.id.widget_page_summary, detail)
    views.setTextColor(R.id.widget_page_summary, palette.secondaryText)
    views.setViewVisibility(R.id.widget_page_summary, if (heightDp >= 67) View.VISIBLE else View.GONE)
    if (graph != null) {
      if (page != StatsWidgetView.OVERVIEW) {
        views.setViewVisibility(R.id.widget_page_value, View.GONE)
        views.setTextViewText(R.id.widget_page_summary, "$value\n$detail")
      }
      views.setViewVisibility(R.id.widget_page_chart, View.VISIBLE)
      views.setImageViewBitmap(R.id.widget_page_chart, graph)
      views.setContentDescription(R.id.widget_page_chart, graphDescription)
    }
    return views
  }

  private fun plural(count: Int, singular: String, plural: String) = "$count ${if (count == 1) singular else plural}"

  private fun activityChart(
    snapshot: WidgetStats.Snapshot,
    width: Int,
    height: Int,
    palette: WidgetPalette
  ): Bitmap = WidgetCharts.renderActivityBars(
    snapshot.dailyActivity,
    (width * 2).coerceIn(140, 400),
    ((height - 44) * 2).coerceIn(96, 220),
    palette.chart
  )
}
