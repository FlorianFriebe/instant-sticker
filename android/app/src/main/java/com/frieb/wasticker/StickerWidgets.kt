package com.frieb.wasticker

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.util.Log
import android.view.View
import android.widget.RemoteViews
import com.frieb.wasticker.capture.OverlayPrefs
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.widgets.Config
import com.frieb.wasticker.widgets.RecentWidgetView
import com.frieb.wasticker.widgets.ShowcaseMode
import com.frieb.wasticker.widgets.ShowcaseTransition
import com.frieb.wasticker.widgets.WidgetAction
import com.frieb.wasticker.widgets.WidgetBackground
import com.frieb.wasticker.widgets.WidgetMotion
import com.frieb.wasticker.widgets.WidgetPages
import com.frieb.wasticker.widgets.WidgetPalette
import com.frieb.wasticker.widgets.WidgetPrefs
import com.frieb.wasticker.widgets.WidgetSizeClass
import com.frieb.wasticker.widgets.WidgetStats
import com.frieb.wasticker.widgets.WidgetStatsPages
import java.io.File
import java.util.concurrent.Executors

/**
 * Updates placed home widgets from their settings, stored stickers and the magnet's current state.
 */
object StickerWidgets {
  const val RECENT_COUNT = 4
  const val RECENT_LARGE_COUNT = 8
  private const val SHOWCASE_SLIDE_COUNT = 8
  private const val THUMB_PX = 192
  private const val SHOWCASE_PX = 256
  const val EXTRA_OPEN_TAB = "com.frieb.wasticker.OPEN_TAB"

  private val executor = Executors.newSingleThreadExecutor()
  private var lastMagnetState: Boolean? = null

  @Volatile private var portraitNow = true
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
  private data class WidgetDimensions(
    /** Size as currently shown: portrait uses min width × max height, landscape the reverse. */
    val shownWidthDp: Int,
    val shownHeightDp: Int
  ) {
    val sizeClass = WidgetStats.sizeClass(shownWidthDp, shownHeightDp)
  }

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
   * Redraws all placed widgets; cheap no-op when none are placed.
   * Safe from any thread. Pass [done] from [AppWidgetProvider] (goAsync's finish).
   */
  fun updateAll(context: Context, done: (() -> Unit)? = null) {
    val app = context.applicationContext
    executor.execute {
      try {
        val mgr = AppWidgetManager.getInstance(app)
        portraitNow = app.resources.configuration.orientation != Configuration.ORIENTATION_LANDSCAPE
        val recentIds = mgr.getAppWidgetIds(ComponentName(app, RecentStickersWidget::class.java))
        val statsIds = mgr.getAppWidgetIds(ComponentName(app, StickerStatsWidget::class.java))
        val quickIds = mgr.getAppWidgetIds(ComponentName(app, QuickActionWidget::class.java))
        val showcaseIds = mgr.getAppWidgetIds(ComponentName(app, StickerShowcaseWidget::class.java))
        val directIds = listOf(
          CreateStickerWidget::class.java to WidgetAction.CREATE,
          StickerPacksWidget::class.java to WidgetAction.PACKS,
          StickerMagnetWidget::class.java to WidgetAction.MAGNET,
          StickerCatchWidget::class.java to WidgetAction.MAGNET
        ).map { (provider, action) -> mgr.getAppWidgetIds(ComponentName(app, provider)) to action }
        val running = StickerCaptureWatcherService.isRunning
        val justDisabled = lastMagnetState == true && !running
        lastMagnetState = running
        val needPacks = recentIds.isNotEmpty() || statsIds.isNotEmpty() || showcaseIds.isNotEmpty()
        val packs = if (needPacks) StickerPackStore.loadPacks(app) else emptyList()
        val stats = if (statsIds.isNotEmpty()) WidgetStats.compute(packs) else null

        for (id in recentIds) {
          mgr.updateAppWidget(id, recentViews(app, id, dimensionsFor(mgr, id), packs))
        }
        if (stats != null) {
          for (id in statsIds) {
            mgr.updateAppWidget(id, statsViews(app, id, dimensionsFor(mgr, id), stats))
          }
        }
        for (id in quickIds) {
          mgr.updateAppWidget(id, quickViews(app, id, dimensionsFor(mgr, id), null, running, justDisabled))
        }
        for ((ids, action) in directIds) {
          for (id in ids) {
            mgr.updateAppWidget(id, quickViews(app, id, dimensionsFor(mgr, id), action, running, justDisabled))
          }
        }
        for (id in showcaseIds) {
          mgr.updateAppWidget(id, showcaseViews(app, id, dimensionsFor(mgr, id), packs))
        }
      } catch (error: Exception) {
        Log.w("StickerWidgets", "Could not update home widgets: ${error.javaClass.simpleName}")
      } finally {
        done?.invoke()
      }
    }
  }

  private fun dimensionsFor(mgr: AppWidgetManager, widgetId: Int): WidgetDimensions {
    val opts = mgr.getAppWidgetOptions(widgetId)
    val w = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 180).coerceAtLeast(56)
    val h = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 120).coerceAtLeast(56)
    val maxW = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, w).coerceAtLeast(w)
    val maxH = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, h).coerceAtLeast(h)
    return WidgetDimensions(
      shownWidthDp = if (portraitNow) w else maxW,
      shownHeightDp = if (portraitNow) maxH else h
    )
  }

  private fun isNightMode(context: Context): Boolean =
    (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
      Configuration.UI_MODE_NIGHT_YES

  private fun applyCardBackground(
    context: Context,
    views: RemoteViews,
    dims: WidgetDimensions,
    cfg: Config,
    defaultAccentSurface: Boolean = false
  ): WidgetPalette {
    val night = isNightMode(context)
    val scale = 2.0f
    val bgW = (dims.shownWidthDp * scale).toInt().coerceIn(56, 720)
    val bgH = (dims.shownHeightDp * scale).toInt().coerceIn(56, 720)
    val bgBmp = WidgetBackground.renderCard(
      widthPx = bgW,
      heightPx = bgH,
      density = scale,
      config = cfg,
      isNight = night,
      defaultAccentSurface = defaultAccentSurface
    )
    views.setImageViewBitmap(R.id.widget_bg_image, bgBmp)
    return WidgetBackground.resolvePalette(cfg, night, defaultAccentSurface)
  }

  /** Colors a particle or fragment loop; Android 12+ only, older versions keep the drawable's own color. */
  private fun tintLoop(views: RemoteViews, viewId: Int, color: Int) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      views.setColorStateList(viewId, "setIndeterminateTintList", ColorStateList.valueOf(color))
    }
  }

  /** Colors a round button's shape; Android 12+ only, older versions keep the orange of the drawable. */
  private fun tintBackground(views: RemoteViews, viewId: Int, color: Int) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      views.setColorStateList(viewId, "setBackgroundTintList", ColorStateList.valueOf(color))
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
    dims: WidgetDimensions,
    packs: List<StickerPackStore.PackRecord>
  ): RemoteViews {
    val cfg = WidgetPrefs.load(context, widgetId)
    val palette = WidgetBackground.resolvePalette(cfg, isNightMode(context))
    val recent = recentStickers(packs, RECENT_LARGE_COUNT)
    val rotate = animationsEnabled(context)
    val pages = ArrayList<RemoteViews>()
    val showGrid = RecentWidgetView.GRID in cfg.recentViews || recent.isEmpty()
    if (showGrid) pages.add(recentGrid(context, widgetId, dims, recent, palette, rotate))
    if (RecentWidgetView.SLIDESHOW in cfg.recentViews) {
      val slides = if (!rotate) recent.take(if (pages.isEmpty()) 1 else 0) else recent.take(RECENT_COUNT)
      for ((index, item) in slides.withIndex()) {
        val page = RemoteViews(context.packageName, R.layout.widget_recent_focus)
        page.setTextColor(R.id.widget_recent_title, palette.primaryText)
        page.setInt(R.id.widget_new, "setColorFilter", palette.chart.accent)
        page.setOnClickPendingIntent(R.id.widget_new, openApp(context, "create", 7302))
        bindSticker(context, page, R.id.widget_single_image, item, THUMB_PX, 7800 + index)
        pages.add(page)
      }
    }
    val views = WidgetPages.card(context, pages, cfg.interval.millis)
    applyCardBackground(context, views, dims, cfg)
    return views
  }

  private fun recentGrid(
    context: Context,
    widgetId: Int,
    dims: WidgetDimensions,
    recent: List<Pair<String, StickerPackStore.StickerEntry>>,
    palette: WidgetPalette,
    animate: Boolean
  ): RemoteViews {
    val isStrip = dims.shownHeightDp < 100
    val isLarge = dims.sizeClass == WidgetSizeClass.LARGE_4X3
    val count = if (isLarge) RECENT_LARGE_COUNT else (dims.shownWidthDp / 48).coerceIn(1, RECENT_COUNT)
    val shift = WidgetMotion.nextShift(
      WidgetPrefs.loadRecentShift(context, widgetId),
      recent.firstOrNull()?.let { (packId, sticker) -> stickerRequest(packId, sticker.fileName) }
    )
    WidgetPrefs.saveRecentShift(context, widgetId, shift)
    val layout = when {
      isStrip && !animate -> R.layout.widget_recent_strip
      isStrip && shift.variant == 0 -> R.layout.widget_recent_strip_shift_a
      isStrip -> R.layout.widget_recent_strip_shift_b
      isLarge && !animate -> R.layout.widget_recent_large
      isLarge && shift.variant == 0 -> R.layout.widget_recent_large_shift_a
      isLarge -> R.layout.widget_recent_large_shift_b
      !animate -> R.layout.widget_recent
      shift.variant == 0 -> R.layout.widget_recent_shift_a
      else -> R.layout.widget_recent_shift_b
    }
    val views = RemoteViews(context.packageName, layout)
    views.setImageViewResource(R.id.widget_bg_image, android.R.color.transparent)
    if (!isStrip) {
      views.setTextColor(R.id.widget_recent_title, palette.primaryText)
      val magnet = dims.shownWidthDp >= 260
      views.setViewVisibility(R.id.widget_catch_pill, if (magnet) View.VISIBLE else View.GONE)
      if (magnet) {
        views.setTextViewText(
          R.id.widget_catch_pill,
          if (StickerCaptureWatcherService.isRunning) "Magnet an" else "Magnet aus"
        )
        views.setTextColor(R.id.widget_catch_pill, palette.onButton)
        tintBackground(views, R.id.widget_catch_pill, palette.button)
        views.setOnClickPendingIntent(R.id.widget_catch_pill, toggleCatch(context))
      }
    }
    views.setInt(R.id.widget_new, "setColorFilter", palette.onButton)
    tintBackground(views, R.id.widget_new, palette.button)
    val capacity = if (isLarge) RECENT_LARGE_COUNT else RECENT_COUNT
    for (i in 0 until capacity) {
      val id = thumbIds[i]
      val item = if (i < count) recent.getOrNull(i) else null
      views.setViewVisibility(id, if (item != null) View.VISIBLE else View.GONE)
      if (item != null) bindSticker(context, views, id, item, THUMB_PX, 7310 + i)
    }
    // Stands on its own tile, which is light or dark with the system, not with the card.
    views.setTextColor(R.id.widget_empty, context.getColor(R.color.widget_text))
    views.setViewVisibility(R.id.widget_empty, if (recent.isEmpty()) View.VISIBLE else View.GONE)
    views.setOnClickPendingIntent(R.id.widget_new, openApp(context, "create", 7302))
    views.setOnClickPendingIntent(R.id.widget_empty, openApp(context, "create", 7304))
    return views
  }

  private fun showcaseViews(
    context: Context,
    widgetId: Int,
    dims: WidgetDimensions,
    packs: List<StickerPackStore.PackRecord>
  ): RemoteViews {
    val cfg = WidgetPrefs.load(context, widgetId)
    val selected = WidgetStats.selectShowcaseStickers(packs, cfg, SHOWCASE_SLIDE_COUNT)
    val isSingle = cfg.showcaseMode == ShowcaseMode.SINGLE ||
      selected.size <= 1 ||
      !cfg.slideshowEnabled ||
      !animationsEnabled(context)
    val isStack = cfg.transition == ShowcaseTransition.STACK
    val layout = when {
      isSingle -> R.layout.widget_showcase_single
      isStack -> R.layout.widget_showcase_stack
      else -> R.layout.widget_showcase_slideshow
    }
    val views = RemoteViews(context.packageName, layout)
    val palette = applyCardBackground(context, views, dims, cfg)
    views.setTextViewText(R.id.widget_showcase_badge, WidgetStats.showcaseLabel(packs, cfg))
    views.setTextColor(R.id.widget_showcase_badge, palette.primaryText)
    views.setViewVisibility(
      R.id.widget_showcase_badge,
      if (cfg.showHeader && selected.isNotEmpty()) View.VISIBLE else View.GONE
    )
    views.setTextColor(R.id.widget_empty, palette.primaryText)
    views.setViewVisibility(R.id.widget_empty, if (selected.isEmpty()) View.VISIBLE else View.GONE)
    views.setOnClickPendingIntent(R.id.widget_empty, openApp(context, "create", 7600 + widgetId))
    if (isSingle) {
      val item = selected.firstOrNull()
      views.setViewVisibility(R.id.widget_single_image, if (item == null) View.GONE else View.VISIBLE)
      if (item != null) bindSticker(context, views, R.id.widget_single_image, item, SHOWCASE_PX, 7610 + widgetId)
      return views
    }

    views.setInt(R.id.widget_flipper, "setFlipInterval", cfg.interval.millis)
    views.removeAllViews(R.id.widget_flipper)
    if (isStack) {
      views.setInt(R.id.widget_stack_back_0, "setColorFilter", palette.accentLight)
      views.setInt(R.id.widget_stack_back_1, "setColorFilter", palette.accentLight)
    }
    for ((index, item) in selected.withIndex()) {
      val page = RemoteViews(context.packageName, R.layout.widget_showcase_frame)
      bindSticker(context, page, R.id.widget_single_image, item, SHOWCASE_PX, 7620 + widgetId * 10 + index)
      views.addView(R.id.widget_flipper, page)
    }
    return views
  }

  private fun statsViews(
    context: Context,
    widgetId: Int,
    dims: WidgetDimensions,
    snapshot: WidgetStats.Snapshot
  ): RemoteViews {
    val cfg = WidgetPrefs.load(context, widgetId)
    val palette = WidgetBackground.resolvePalette(cfg, isNightMode(context))
    val selected = if (animationsEnabled(context)) cfg.statsViews.toList() else cfg.statsViews.take(1)
    val pages = selected.map { page ->
      WidgetStatsPages.render(context, snapshot, page, dims.shownWidthDp, dims.shownHeightDp, palette)
    }
    return WidgetPages.card(context, pages, cfg.interval.millis).apply {
      applyCardBackground(context, this, dims, cfg)
      setOnClickPendingIntent(R.id.widget_root, openApp(context, "packs", 7320))
    }
  }

  private fun quickViews(
    context: Context,
    widgetId: Int,
    dims: WidgetDimensions,
    fixedAction: WidgetAction?,
    running: Boolean,
    justDisabled: Boolean
  ): RemoteViews {
    val cfg = WidgetPrefs.load(context, widgetId)
    val action = fixedAction ?: cfg.action
    val legacyDeck = fixedAction == null && dims.shownWidthDp >= 220
    val layout = when {
      legacyDeck -> R.layout.widget_quick_wide
      dims.shownHeightDp >= 110 -> R.layout.widget_quick_2x2
      else -> R.layout.widget_quick_1x1
    }
    val views = RemoteViews(context.packageName, layout)
    val palette = applyCardBackground(context, views, dims, cfg, defaultAccentSurface = true)
    if (legacyDeck) {
      bindMagnet(context, views, palette, running, justDisabled, R.id.widget_quick_btn_magnet)
      views.setOnClickPendingIntent(R.id.widget_quick_btn_create, openApp(context, "create", 7330))
      views.setOnClickPendingIntent(R.id.widget_quick_btn_packs, openApp(context, "packs", 7331))
      views.setOnClickPendingIntent(R.id.widget_quick_btn_magnet, toggleCatch(context, 7332))
      return views
    }

    val isMagnet = action == WidgetAction.MAGNET
    views.setViewVisibility(R.id.widget_quick_icon, if (isMagnet) View.GONE else View.VISIBLE)
    if (isMagnet) {
      bindMagnet(context, views, palette, running, justDisabled, R.id.widget_root)
    } else {
      views.setViewVisibility(R.id.widget_quick_magnet, View.GONE)
      views.setViewVisibility(R.id.widget_quick_magnet_off, View.GONE)
      views.setViewVisibility(R.id.widget_quick_magnet_static, View.GONE)
      val icon = if (action == WidgetAction.CREATE) R.drawable.ic_widget_plus else R.drawable.ic_widget_packs
      views.setImageViewResource(R.id.widget_quick_icon, icon)
      views.setInt(R.id.widget_quick_icon, "setColorFilter", palette.primaryText)
      views.setContentDescription(R.id.widget_root, action.label)
    }
    val click = when (action) {
      WidgetAction.CREATE -> openApp(context, "create", 7500 + widgetId)
      WidgetAction.PACKS -> openApp(context, "packs", 7500 + widgetId)
      WidgetAction.MAGNET -> toggleCatch(context, 7500 + widgetId)
    }
    views.setOnClickPendingIntent(R.id.widget_root, click)
    return views
  }

  private fun bindMagnet(
    context: Context,
    views: RemoteViews,
    palette: WidgetPalette,
    running: Boolean,
    justDisabled: Boolean,
    actionId: Int
  ) {
    val animations = animationsEnabled(context)
    val turningOff = animations && justDisabled
    val pulling = animations && running
    views.setViewVisibility(R.id.widget_quick_magnet, if (pulling) View.VISIBLE else View.GONE)
    views.setViewVisibility(R.id.widget_quick_magnet_off, if (turningOff) View.VISIBLE else View.GONE)
    views.setViewVisibility(R.id.widget_quick_magnet_static, if (pulling || turningOff) View.GONE else View.VISIBLE)
    views.setImageViewResource(
      R.id.widget_quick_magnet_static,
      if (running) R.drawable.ic_widget_magnet_on else R.drawable.ic_widget_magnet_off
    )
    views.setInt(R.id.widget_quick_magnet_static, "setColorFilter", palette.primaryText)
    tintLoop(views, R.id.widget_quick_magnet, palette.primaryText)
    tintLoop(views, R.id.widget_quick_magnet_off, palette.primaryText)
    val status = catchStatus(running, OverlayPrefs.getInbox(context).size)
    views.setContentDescription(actionId, "Sticker-Magnet: $status. ${catchSwitchLabel(running)}")
  }

  private fun bindSticker(
    context: Context,
    views: RemoteViews,
    id: Int,
    item: Pair<String, StickerPackStore.StickerEntry>,
    sizePx: Int,
    requestCode: Int
  ) {
    val (packId, sticker) = item
    val bitmap = loadThumb(File(StickerPackStore.packDir(context, packId), sticker.fileName), sizePx)
    if (bitmap == null) {
      views.setImageViewResource(id, android.R.color.transparent)
    } else {
      views.setImageViewBitmap(id, bitmap)
    }
    views.setContentDescription(id, "Sticker öffnen")
    views.setOnClickPendingIntent(id, openApp(context, stickerRequest(packId, sticker.fileName), requestCode))
  }

  private fun animationsEnabled(context: Context): Boolean =
    Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) > 0f

  private fun loadThumb(file: File, targetPx: Int): Bitmap? {
    if (!file.exists()) return null
    return try {
      val sample = (512 / targetPx).coerceAtLeast(1)
      val opts = BitmapFactory.Options().apply { inSampleSize = sample }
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

class StickerShowcaseWidget : BaseStickerWidgetProvider()

class CreateStickerWidget : BaseStickerWidgetProvider()

class StickerPacksWidget : BaseStickerWidgetProvider()

class StickerMagnetWidget : BaseStickerWidgetProvider()
