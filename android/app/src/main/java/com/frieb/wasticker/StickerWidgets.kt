package com.frieb.wasticker

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews
import com.frieb.wasticker.capture.OverlayPrefs
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.widgets.ChartPalette
import com.frieb.wasticker.widgets.WidgetAction
import com.frieb.wasticker.widgets.WidgetCharts
import com.frieb.wasticker.widgets.WidgetPrefs
import com.frieb.wasticker.widgets.WidgetSizeClass
import com.frieb.wasticker.widgets.WidgetStats
import com.frieb.wasticker.widgets.WidgetTheme
import java.io.File
import java.util.concurrent.Executors

/**
 * Homescreen widget suite: freely resizable, themeable, reconfigurable widgets with native
 * animations and Canvas visualizations:
 * - [RecentStickersWidget]: 2×2 animated ViewFlipper carousel, 4×1 strip, 4×2 classic, 4×3+ 8-grid.
 * - [StickerCatchWidget]: 1×1 big button, 2×1 pill, 2×2 hero with pulse ring, 4×2 command bar.
 * - [StickerStatsWidget]: radial donut progress ring, 7-day activity bars, top-3 pack fill bars.
 * - [QuickActionWidget]: customizable big action button (1×1 / 2×2 / 4×2 command deck).
 */
object StickerWidgets {
  const val RECENT_COUNT = 4
  const val RECENT_LARGE_COUNT = 8
  private const val THUMB_PX = 160
  const val EXTRA_OPEN_TAB = "com.frieb.wasticker.OPEN_TAB"

  private val executor = Executors.newSingleThreadExecutor()
  private val thumbIds = intArrayOf(
    R.id.widget_thumb_0,
    R.id.widget_thumb_1,
    R.id.widget_thumb_2,
    R.id.widget_thumb_3,
    R.id.widget_thumb_4,
    R.id.widget_thumb_5,
    R.id.widget_thumb_6,
    R.id.widget_thumb_7
  )

  /** Newest real stickers across all packs, newest first. Pure, for tests. */
  fun recentStickers(
    packs: List<StickerPackStore.PackRecord>,
    count: Int = RECENT_COUNT
  ): List<Pair<String, StickerPackStore.StickerEntry>> =
    packs.flatMap { p -> p.stickers.filter { !it.isPlaceholder }.map { p.identifier to it } }
      .sortedByDescending { it.second.createdAt }
      .take(count)

  /** Open-request for one sticker's large view in the app ("sticker:<pack>:<file>"). Pure, for tests. */
  fun stickerRequest(packId: String, fileName: String): String = "sticker:$packId:$fileName"

  /** Label of the Sticker-Magnet widget's switch: what a tap will do. Pure, for tests. */
  fun catchSwitchLabel(running: Boolean): String = if (running) "Ausschalten" else "Einschalten"

  /** Status line of the Sticker-Magnet widget, e.g. "An · 3 neue". Pure, for tests. */
  fun catchStatus(running: Boolean, newCount: Int): String = when {
    !running -> "Aus"
    newCount > 0 -> "An · $newCount neue"
    else -> "An"
  }

  /**
   * Redraws all placed widgets across all four widget types; cheap no-op when none are placed.
   * Safe from any thread. Pass [done] from [AppWidgetProvider] (goAsync's finish).
   */
  fun updateAll(context: Context, done: (() -> Unit)? = null) {
    val app = context.applicationContext
    executor.execute {
      try {
        val mgr = AppWidgetManager.getInstance(app)
        val recentIds = mgr.getAppWidgetIds(ComponentName(app, RecentStickersWidget::class.java))
        val catchIds = mgr.getAppWidgetIds(ComponentName(app, StickerCatchWidget::class.java))
        val statsIds = mgr.getAppWidgetIds(ComponentName(app, StickerStatsWidget::class.java))
        val quickIds = mgr.getAppWidgetIds(ComponentName(app, QuickActionWidget::class.java))
        val needPacks = recentIds.isNotEmpty() || statsIds.isNotEmpty()
        val packs = if (needPacks) StickerPackStore.loadPacks(app) else emptyList()
        val stats = if (statsIds.isNotEmpty()) WidgetStats.compute(packs) else null

        for (id in recentIds) {
          mgr.updateAppWidget(id, recentViews(app, id, sizeFor(mgr, id), packs))
        }
        for (id in catchIds) {
          mgr.updateAppWidget(id, catchViews(app, id, sizeFor(mgr, id)))
        }
        if (stats != null) {
          for (id in statsIds) {
            mgr.updateAppWidget(id, statsViews(app, id, sizeFor(mgr, id), stats))
          }
        }
        for (id in quickIds) {
          mgr.updateAppWidget(id, quickViews(app, id, sizeFor(mgr, id)))
        }
      } catch (_: Exception) {
      } finally {
        done?.invoke()
      }
    }
  }

  private fun sizeFor(mgr: AppWidgetManager, widgetId: Int): WidgetSizeClass {
    val opts = mgr.getAppWidgetOptions(widgetId)
    val w = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 180)
    val h = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 120)
    return WidgetStats.sizeClass(w, h)
  }

  private fun isNightMode(context: Context): Boolean =
    (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
      Configuration.UI_MODE_NIGHT_YES

  private data class ThemeLook(
    val bgRes: Int,
    val primaryText: Int,
    val secondaryText: Int,
    val chart: ChartPalette
  )

  private fun themeLook(context: Context, theme: WidgetTheme, defaultOrange: Boolean = false): ThemeLook {
    val resolved = if (theme == WidgetTheme.SYSTEM) {
      when {
        defaultOrange -> WidgetTheme.ORANGE
        isNightMode(context) -> WidgetTheme.DARK
        else -> WidgetTheme.LIGHT
      }
    } else {
      theme
    }
    return when (resolved) {
      WidgetTheme.ORANGE -> ThemeLook(
        bgRes = R.drawable.widget_bg_orange,
        primaryText = Color.WHITE,
        secondaryText = Color.parseColor("#E6FFFFFF"),
        chart = ChartPalette(
          track = Color.parseColor("#44FFFFFF"),
          accent = Color.WHITE,
          secondary = Color.parseColor("#CCFFFFFF"),
          textPrimary = Color.WHITE,
          textSecondary = Color.parseColor("#E6FFFFFF")
        )
      )
      WidgetTheme.DARK -> ThemeLook(
        bgRes = R.drawable.widget_bg_dark,
        primaryText = Color.parseColor("#F2F2F2"),
        secondaryText = Color.parseColor("#9A9A9A"),
        chart = ChartPalette(
          track = Color.parseColor("#333333"),
          accent = Color.parseColor("#FF6117"),
          secondary = Color.parseColor("#FF9A68"),
          textPrimary = Color.parseColor("#F2F2F2"),
          textSecondary = Color.parseColor("#9A9A9A")
        )
      )
      WidgetTheme.GLASS -> ThemeLook(
        bgRes = R.drawable.widget_bg_glass,
        primaryText = Color.WHITE,
        secondaryText = Color.parseColor("#CCFFFFFF"),
        chart = ChartPalette(
          track = Color.parseColor("#38FFFFFF"),
          accent = Color.parseColor("#FF6117"),
          secondary = Color.parseColor("#FFA67A"),
          textPrimary = Color.WHITE,
          textSecondary = Color.parseColor("#CCFFFFFF")
        )
      )
      else -> ThemeLook(
        bgRes = R.drawable.widget_bg_light,
        primaryText = Color.parseColor("#252525"),
        secondaryText = Color.parseColor("#5C5C5C"),
        chart = ChartPalette(
          track = Color.parseColor("#EAEAEA"),
          accent = Color.parseColor("#FF6117"),
          secondary = Color.parseColor("#FF9A68"),
          textPrimary = Color.parseColor("#252525"),
          textSecondary = Color.parseColor("#5C5C5C")
        )
      )
    }
  }

  private fun openApp(context: Context, tab: String, requestCode: Int): PendingIntent {
    val intent = Intent(context, MainActivity::class.java).apply {
      putExtra(EXTRA_OPEN_TAB, tab)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    }
    return PendingIntent.getActivity(
      context,
      requestCode,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun toggleCatch(context: Context, requestCode: Int = 7301): PendingIntent {
    val intent = Intent(context, WatcherToggleActivity::class.java).apply {
      putExtra(WatcherToggleActivity.EXTRA_TOGGLE, true)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    return PendingIntent.getActivity(
      context,
      requestCode,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun recentViews(
    context: Context,
    widgetId: Int,
    size: WidgetSizeClass,
    packs: List<StickerPackStore.PackRecord>
  ): RemoteViews {
    val cfg = WidgetPrefs.load(context, widgetId)
    val look = themeLook(context, cfg.theme)
    val layout = when (size) {
      WidgetSizeClass.COMPACT_1X1, WidgetSizeClass.WIDE_2X1, WidgetSizeClass.SQUARE_2X2 ->
        R.layout.widget_recent_carousel
      WidgetSizeClass.STRIP_4X1 -> R.layout.widget_recent_strip
      WidgetSizeClass.MEDIUM_4X2 -> R.layout.widget_recent
      WidgetSizeClass.LARGE_4X3 -> R.layout.widget_recent_large
    }
    val slotCount = if (layout == R.layout.widget_recent_large) RECENT_LARGE_COUNT else RECENT_COUNT
    val views = RemoteViews(context.packageName, layout)
    views.setInt(R.id.widget_root, "setBackgroundResource", look.bgRes)
    if (layout != R.layout.widget_recent_strip) {
      views.setTextColor(R.id.widget_recent_title, look.primaryText)
    }

    val recent = recentStickers(packs, slotCount)
    for (i in 0 until slotCount) {
      val id = thumbIds[i]
      val item = recent.getOrNull(i)
      val bmp = item?.let { (packId, s) -> loadThumb(File(StickerPackStore.packDir(context, packId), s.fileName)) }
      if (bmp != null) {
        views.setImageViewBitmap(id, bmp)
      } else {
        views.setImageViewResource(id, android.R.color.transparent)
      }
      if (layout != R.layout.widget_recent_carousel) {
        views.setViewVisibility(id, if (recent.isEmpty()) View.GONE else View.VISIBLE)
      }
      val request = item?.let { (packId, s) -> stickerRequest(packId, s.fileName) } ?: "packs"
      views.setOnClickPendingIntent(id, openApp(context, request, 7310 + i))
    }

    if (layout == R.layout.widget_recent_carousel) {
      views.setViewVisibility(R.id.widget_flipper, if (recent.isEmpty()) View.GONE else View.VISIBLE)
    }
    views.setViewVisibility(R.id.widget_empty, if (recent.isEmpty()) View.VISIBLE else View.GONE)
    if (layout == R.layout.widget_recent || layout == R.layout.widget_recent_large) {
      views.setTextViewText(
        R.id.widget_catch_pill,
        if (StickerCaptureWatcherService.isRunning) "Magnet an" else "Magnet aus"
      )
      views.setOnClickPendingIntent(R.id.widget_catch_pill, toggleCatch(context))
    }
    views.setOnClickPendingIntent(R.id.widget_new, openApp(context, "create", 7302))
    views.setOnClickPendingIntent(R.id.widget_empty, openApp(context, "create", 7304))
    return views
  }

  private fun catchViews(context: Context, widgetId: Int, size: WidgetSizeClass): RemoteViews {
    val cfg = WidgetPrefs.load(context, widgetId)
    val look = themeLook(context, cfg.theme, defaultOrange = true)
    val layout = when (size) {
      WidgetSizeClass.COMPACT_1X1 -> R.layout.widget_catch_1x1
      WidgetSizeClass.WIDE_2X1 -> R.layout.widget_catch_2x1
      WidgetSizeClass.SQUARE_2X2 -> R.layout.widget_catch
      WidgetSizeClass.STRIP_4X1, WidgetSizeClass.MEDIUM_4X2, WidgetSizeClass.LARGE_4X3 ->
        R.layout.widget_catch_wide
    }
    val views = RemoteViews(context.packageName, layout)
    val running = StickerCaptureWatcherService.isRunning
    views.setInt(R.id.widget_root, "setBackgroundResource", look.bgRes)
    views.setViewVisibility(R.id.widget_catch_pulse, if (running) View.VISIBLE else View.GONE)

    if (layout == R.layout.widget_catch_1x1) {
      views.setOnClickPendingIntent(R.id.widget_root, toggleCatch(context, 7400 + widgetId))
      return views
    }

    views.setTextColor(R.id.widget_catch_title, look.primaryText)
    views.setTextColor(R.id.widget_catch_status, look.secondaryText)
    views.setTextViewText(R.id.widget_catch_status, catchStatus(running, OverlayPrefs.getInbox(context).size))
    views.setTextViewText(R.id.widget_catch_switch, catchSwitchLabel(running))
    views.setInt(
      R.id.widget_catch_switch,
      "setBackgroundResource",
      if (running) R.drawable.widget_catch_switch_on else R.drawable.widget_catch_switch_off
    )
    views.setTextColor(
      R.id.widget_catch_switch,
      context.getColor(if (running) R.color.widget_on_accent else R.color.colorPrimary)
    )
    views.setOnClickPendingIntent(R.id.widget_catch_switch, toggleCatch(context, 7400 + widgetId))
    views.setOnClickPendingIntent(R.id.widget_root, openApp(context, "create", 7303))
    if (layout == R.layout.widget_catch_wide) {
      views.setOnClickPendingIntent(R.id.widget_action_new, openApp(context, "create", 7305))
      views.setOnClickPendingIntent(R.id.widget_action_packs, openApp(context, "packs", 7306))
    }
    return views
  }

  private fun statsViews(
    context: Context,
    widgetId: Int,
    size: WidgetSizeClass,
    snapshot: WidgetStats.Snapshot
  ): RemoteViews {
    val cfg = WidgetPrefs.load(context, widgetId)
    val look = themeLook(context, cfg.theme)
    val layout = when (size) {
      WidgetSizeClass.COMPACT_1X1, WidgetSizeClass.WIDE_2X1, WidgetSizeClass.SQUARE_2X2 ->
        R.layout.widget_stats_compact
      WidgetSizeClass.STRIP_4X1, WidgetSizeClass.MEDIUM_4X2 -> R.layout.widget_stats_wide
      WidgetSizeClass.LARGE_4X3 -> R.layout.widget_stats_large
    }
    val views = RemoteViews(context.packageName, layout)
    views.setInt(R.id.widget_root, "setBackgroundResource", look.bgRes)
    views.setImageViewBitmap(
      R.id.widget_stats_donut,
      WidgetCharts.renderDonutRing(snapshot, 280, 280, look.chart)
    )
    val syncText = if (snapshot.pendingPacks > 0) {
      "${snapshot.pendingPacks} offen"
    } else if (snapshot.totalPacks > 0) {
      "WhatsApp aktuell"
    } else {
      "Loslegen"
    }
    views.setTextColor(R.id.widget_stats_meta, look.secondaryText)
    views.setTextViewText(
      R.id.widget_stats_meta,
      "${snapshot.totalPacks} Packs · ${snapshot.animatedCount} GIFs · $syncText"
    )
    if (layout == R.layout.widget_stats_wide || layout == R.layout.widget_stats_large) {
      views.setTextColor(R.id.widget_stats_chart_title, look.primaryText)
      views.setImageViewBitmap(
        R.id.widget_stats_bars,
        WidgetCharts.renderActivityBars(snapshot.dailyActivity, 420, 200, look.chart)
      )
    }
    if (layout == R.layout.widget_stats_large) {
      views.setImageViewBitmap(
        R.id.widget_stats_packs,
        WidgetCharts.renderPackBars(snapshot.topPacks, 680, 240, look.chart)
      )
    }
    views.setOnClickPendingIntent(R.id.widget_root, openApp(context, "packs", 7320))
    return views
  }

  private fun quickViews(context: Context, widgetId: Int, size: WidgetSizeClass): RemoteViews {
    val cfg = WidgetPrefs.load(context, widgetId)
    val look = themeLook(context, cfg.theme, defaultOrange = true)
    val layout = when (size) {
      WidgetSizeClass.COMPACT_1X1 -> R.layout.widget_quick_1x1
      WidgetSizeClass.WIDE_2X1, WidgetSizeClass.SQUARE_2X2 -> R.layout.widget_quick_2x2
      WidgetSizeClass.STRIP_4X1, WidgetSizeClass.MEDIUM_4X2, WidgetSizeClass.LARGE_4X3 ->
        R.layout.widget_quick_wide
    }
    val views = RemoteViews(context.packageName, layout)
    views.setInt(R.id.widget_root, "setBackgroundResource", look.bgRes)

    if (layout == R.layout.widget_quick_wide) {
      views.setOnClickPendingIntent(R.id.widget_quick_btn_create, openApp(context, "create", 7330))
      views.setOnClickPendingIntent(R.id.widget_quick_btn_packs, openApp(context, "packs", 7331))
      views.setOnClickPendingIntent(R.id.widget_quick_btn_magnet, toggleCatch(context, 7332))
      return views
    }

    val running = StickerCaptureWatcherService.isRunning
    val isMagnet = cfg.action == WidgetAction.MAGNET
    views.setViewVisibility(R.id.widget_quick_pulse, if (isMagnet && running) View.VISIBLE else View.GONE)
    val iconRes = when (cfg.action) {
      WidgetAction.CREATE -> R.drawable.ic_widget_plus
      WidgetAction.PACKS -> R.drawable.ic_widget_packs
      WidgetAction.MAGNET -> R.drawable.ic_widget_catch
    }
    views.setImageViewResource(R.id.widget_quick_icon, iconRes)

    if (layout == R.layout.widget_quick_2x2) {
      val subtitle = when (cfg.action) {
        WidgetAction.CREATE -> "Foto, GIF oder Video"
        WidgetAction.PACKS -> "Alle Sticker-Packs"
        WidgetAction.MAGNET -> catchStatus(running, OverlayPrefs.getInbox(context).size)
      }
      views.setTextColor(R.id.widget_quick_title, look.primaryText)
      views.setTextColor(R.id.widget_quick_subtitle, look.secondaryText)
      views.setTextViewText(R.id.widget_quick_title, cfg.action.label)
      views.setTextViewText(R.id.widget_quick_subtitle, subtitle)
    }

    val click = when (cfg.action) {
      WidgetAction.CREATE -> openApp(context, "create", 7500 + widgetId)
      WidgetAction.PACKS -> openApp(context, "packs", 7500 + widgetId)
      WidgetAction.MAGNET -> toggleCatch(context, 7500 + widgetId)
    }
    views.setOnClickPendingIntent(R.id.widget_root, click)
    return views
  }

  private fun loadThumb(file: File): Bitmap? {
    if (!file.exists()) return null
    return try {
      val opts = BitmapFactory.Options().apply { inSampleSize = 512 / THUMB_PX }
      BitmapFactory.decodeFile(file.absolutePath, opts)
    } catch (_: Exception) {
      null
    }
  }
}

abstract class BaseStickerWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val pending = goAsync()
    StickerWidgets.updateAll(context) { pending.finish() }
  }

  override fun onAppWidgetOptionsChanged(
    context: Context,
    manager: AppWidgetManager,
    appWidgetId: Int,
    newOptions: Bundle
  ) {
    val pending = goAsync()
    StickerWidgets.updateAll(context) { pending.finish() }
  }

  override fun onDeleted(context: Context, appWidgetIds: IntArray) {
    for (id in appWidgetIds) WidgetPrefs.delete(context, id)
  }
}

class RecentStickersWidget : BaseStickerWidgetProvider()

class StickerCatchWidget : BaseStickerWidgetProvider()

class StickerStatsWidget : BaseStickerWidgetProvider()

class QuickActionWidget : BaseStickerWidgetProvider()
