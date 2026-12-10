package com.frieb.wasticker

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.view.View
import android.widget.RemoteViews
import com.frieb.wasticker.capture.OverlayPrefs
import com.frieb.wasticker.packs.StickerPackStore
import java.io.File
import java.util.concurrent.Executors

/**
 * Homescreen widgets: "Zuletzt gemacht" (4×2, W1: stickers open large, one
 * "Neuer Sticker" button) and "Sticker-Magnet" (2×2: switch toggles directly,
 * the rest opens the app).
 */
object StickerWidgets {
  const val RECENT_COUNT = 4
  private const val THUMB_PX = 160
  const val EXTRA_OPEN_TAB = "com.frieb.wasticker.OPEN_TAB"

  private val executor = Executors.newSingleThreadExecutor()
  private val thumbIds = intArrayOf(
    R.id.widget_thumb_0,
    R.id.widget_thumb_1,
    R.id.widget_thumb_2,
    R.id.widget_thumb_3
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
   * Redraws all placed widgets; cheap no-op when none are placed. Safe from any
   * thread. From a widget's onUpdate pass [done] (goAsync's finish), so the
   * process stays alive until the click targets are set.
   */
  fun updateAll(context: Context, done: (() -> Unit)? = null) {
    val app = context.applicationContext
    executor.execute {
      try {
        val mgr = AppWidgetManager.getInstance(app)
        val recentIds = mgr.getAppWidgetIds(ComponentName(app, RecentStickersWidget::class.java))
        val catchIds = mgr.getAppWidgetIds(ComponentName(app, StickerCatchWidget::class.java))
        if (recentIds.isNotEmpty()) mgr.updateAppWidget(recentIds, recentViews(app))
        if (catchIds.isNotEmpty()) mgr.updateAppWidget(catchIds, catchViews(app))
      } catch (_: Exception) {
      } finally {
        done?.invoke()
      }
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

  private fun toggleCatch(context: Context): PendingIntent {
    val intent = Intent(context, WatcherToggleActivity::class.java).apply {
      putExtra(WatcherToggleActivity.EXTRA_TOGGLE, true)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    return PendingIntent.getActivity(
      context,
      7301,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun recentViews(context: Context): RemoteViews {
    val views = RemoteViews(context.packageName, R.layout.widget_recent)
    val recent = recentStickers(StickerPackStore.loadPacks(context))
    thumbIds.forEachIndexed { i, id ->
      val item = recent.getOrNull(i)
      val bmp = item?.let { (packId, s) -> loadThumb(File(StickerPackStore.packDir(context, packId), s.fileName)) }
      if (bmp != null) {
        views.setImageViewBitmap(id, bmp)
      } else {
        views.setImageViewResource(id, android.R.color.transparent)
      }
      views.setViewVisibility(id, if (recent.isEmpty()) View.GONE else View.VISIBLE)
      val request = item?.let { (packId, s) -> stickerRequest(packId, s.fileName) } ?: "packs"
      views.setOnClickPendingIntent(id, openApp(context, request, 7310 + i))
    }
    views.setViewVisibility(R.id.widget_empty, if (recent.isEmpty()) View.VISIBLE else View.GONE)
    views.setTextViewText(
      R.id.widget_catch_pill,
      if (StickerCaptureWatcherService.isRunning) "Magnet an" else "Magnet aus"
    )
    views.setOnClickPendingIntent(R.id.widget_catch_pill, toggleCatch(context))
    // "Neuer Sticker" opens the app's own gallery (the "Erstellen" tab).
    views.setOnClickPendingIntent(R.id.widget_new, openApp(context, "create", 7302))
    views.setOnClickPendingIntent(R.id.widget_empty, openApp(context, "create", 7304))
    return views
  }

  private fun catchViews(context: Context): RemoteViews {
    val views = RemoteViews(context.packageName, R.layout.widget_catch)
    val running = StickerCaptureWatcherService.isRunning
    views.setTextViewText(R.id.widget_catch_status, catchStatus(running, OverlayPrefs.getInbox(context).size))
    // The switch toggles without opening the app; the rest of the widget opens
    // the "Erstellen" tab, where the Sticker-Magnet pill and the inbox are.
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
    views.setOnClickPendingIntent(R.id.widget_catch_switch, toggleCatch(context))
    views.setOnClickPendingIntent(R.id.widget_root, openApp(context, "create", 7303))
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

class RecentStickersWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val pending = goAsync()
    StickerWidgets.updateAll(context) { pending.finish() }
  }
}

class StickerCatchWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val pending = goAsync()
    StickerWidgets.updateAll(context) { pending.finish() }
  }
}
