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
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import com.frieb.wasticker.capture.OverlayPrefs
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.widgets.Config
import com.frieb.wasticker.widgets.DeckFlow
import com.frieb.wasticker.widgets.ShowcaseMode
import com.frieb.wasticker.widgets.ShowcaseTransition
import com.frieb.wasticker.widgets.WidgetAction
import com.frieb.wasticker.widgets.WidgetBackground
import com.frieb.wasticker.widgets.WidgetCharts
import com.frieb.wasticker.widgets.WidgetMotion
import com.frieb.wasticker.widgets.WidgetPalette
import com.frieb.wasticker.widgets.WidgetPrefs
import com.frieb.wasticker.widgets.WidgetSizeClass
import com.frieb.wasticker.widgets.WidgetStats
import java.io.File
import java.util.concurrent.Executors

/**
 * Homescreen widget suite: freely resizable, stackable, themeable, reconfigurable widgets with
 * custom corner radii, accent colors, opacity, brand Magnet vectors, and Canvas charts:
 * - [RecentStickersWidget]: 2×2 animated carousel, 4×1 strip, 4×2 classic, 4×3+ 8-grid; a new
 *   sticker moves the others one place on.
 * - [StickerCatchWidget]: 1×1 bold magnet button, 2×1 bar, 2×2 hero with particles pulled into the poles, 4×2 deck.
 * - [StickerStatsWidget]: big numbers roll through total, streak and week while particles fly in,
 *   then the pack ring; 7-day bars, split bar, top-3 pack bars on the larger sizes.
 * - [QuickActionWidget]: full-bleed action button with particles flying into its icon
 *   (the magnet trembles and pulls them in from the right); 4×1/4×2 deck with particles crossing every tile.
 * - [StickerShowcaseWidget]: slideshow with magnet or stack change and flying fragments, or one sticker.
 * Every loop is a ProgressBar's AnimatedVectorDrawable or a ViewFlipper (tools/widget-motion).
 */
object StickerWidgets {
  const val RECENT_COUNT = 4
  const val RECENT_LARGE_COUNT = 8
  private const val SHOWCASE_SLIDE_COUNT = 8
  private const val THUMB_PX = 256
  private const val SHOWCASE_PX = 384
  const val EXTRA_OPEN_TAB = "com.frieb.wasticker.OPEN_TAB"

  private val executor = Executors.newSingleThreadExecutor()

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
  private val slideIds = intArrayOf(
    R.id.widget_slide_0,
    R.id.widget_slide_1,
    R.id.widget_slide_2,
    R.id.widget_slide_3,
    R.id.widget_slide_4,
    R.id.widget_slide_5,
    R.id.widget_slide_6,
    R.id.widget_slide_7
  )

  private val statsNumIds = intArrayOf(R.id.widget_stats_num_0, R.id.widget_stats_num_1, R.id.widget_stats_num_2)
  private val statsLabelIds = intArrayOf(R.id.widget_stats_lbl_0, R.id.widget_stats_lbl_1, R.id.widget_stats_lbl_2)
  private val statsFxIds = intArrayOf(R.id.widget_stats_fx_0, R.id.widget_stats_fx_1, R.id.widget_stats_fx_2)
  private val slideFxIds = intArrayOf(
    R.id.widget_slide_fx_0,
    R.id.widget_slide_fx_1,
    R.id.widget_slide_fx_2,
    R.id.widget_slide_fx_3,
    R.id.widget_slide_fx_4,
    R.id.widget_slide_fx_5,
    R.id.widget_slide_fx_6,
    R.id.widget_slide_fx_7
  )
  private val deckFlowIds = mapOf(
    DeckFlow.STRIP to R.id.widget_flow_strip,
    DeckFlow.MEDIUM to R.id.widget_flow_medium,
    DeckFlow.WIDE to R.id.widget_flow_wide,
    DeckFlow.LARGE to R.id.widget_flow_large
  )

  private data class WidgetDimensions(
    val widthDp: Int,
    val heightDp: Int,
    val sizeClass: WidgetSizeClass,
    /** Size as currently shown: portrait uses min width × max height, landscape the reverse. */
    val shownWidthDp: Int = widthDp,
    val shownHeightDp: Int = heightDp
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
   * Redraws all placed widgets across all five widget types; cheap no-op when none are placed.
   * Safe from any thread. Pass [done] from [AppWidgetProvider] (goAsync's finish).
   */
  fun updateAll(context: Context, done: (() -> Unit)? = null) {
    val app = context.applicationContext
    executor.execute {
      try {
        val mgr = AppWidgetManager.getInstance(app)
        portraitNow = app.resources.configuration.orientation != Configuration.ORIENTATION_LANDSCAPE
        val recentIds = mgr.getAppWidgetIds(ComponentName(app, RecentStickersWidget::class.java))
        val catchIds = mgr.getAppWidgetIds(ComponentName(app, StickerCatchWidget::class.java))
        val statsIds = mgr.getAppWidgetIds(ComponentName(app, StickerStatsWidget::class.java))
        val quickIds = mgr.getAppWidgetIds(ComponentName(app, QuickActionWidget::class.java))
        val showcaseIds = mgr.getAppWidgetIds(ComponentName(app, StickerShowcaseWidget::class.java))
        val needPacks = recentIds.isNotEmpty() || statsIds.isNotEmpty() || showcaseIds.isNotEmpty()
        val packs = if (needPacks) StickerPackStore.loadPacks(app) else emptyList()
        val stats = if (statsIds.isNotEmpty()) WidgetStats.compute(packs) else null

        for (id in recentIds) {
          mgr.updateAppWidget(id, recentViews(app, id, dimensionsFor(mgr, id), packs))
        }
        for (id in catchIds) {
          mgr.updateAppWidget(id, catchViews(app, id, dimensionsFor(mgr, id)))
        }
        if (stats != null) {
          for (id in statsIds) {
            mgr.updateAppWidget(id, statsViews(app, id, dimensionsFor(mgr, id), stats))
          }
        }
        for (id in quickIds) {
          mgr.updateAppWidget(id, quickViews(app, id, dimensionsFor(mgr, id)))
        }
        for (id in showcaseIds) {
          mgr.updateAppWidget(id, showcaseViews(app, id, dimensionsFor(mgr, id), packs))
        }
      } catch (_: Exception) {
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
    val portrait = portraitNow
    return WidgetDimensions(
      w,
      h,
      WidgetStats.sizeClass(w, h),
      shownWidthDp = if (portrait) w else maxW,
      shownHeightDp = if (portrait) maxH else h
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
    defaultAccentSurface: Boolean = false,
    magneticGlow: Boolean = false
  ): WidgetPalette {
    val night = isNightMode(context)
    val scale = 2.0f
    val bgW = (dims.widthDp * scale).toInt().coerceIn(140, 720)
    val bgH = (dims.heightDp * scale).toInt().coerceIn(140, 720)
    val bgBmp = WidgetBackground.renderCard(
      widthPx = bgW,
      heightPx = bgH,
      density = scale,
      config = cfg,
      isNight = night,
      defaultAccentSurface = defaultAccentSurface,
      magneticGlow = magneticGlow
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
    val isCarousel = dims.sizeClass in setOf(
      WidgetSizeClass.COMPACT_1X1,
      WidgetSizeClass.WIDE_2X1,
      WidgetSizeClass.SQUARE_2X2
    )
    val isLarge = dims.sizeClass == WidgetSizeClass.LARGE_4X3
    val isStrip = dims.sizeClass == WidgetSizeClass.STRIP_4X1
    val slotCount = if (isLarge) RECENT_LARGE_COUNT else RECENT_COUNT
    val recent = recentStickers(packs, slotCount)
    val shift = WidgetMotion.nextShift(
      WidgetPrefs.loadRecentShift(context, widgetId),
      recent.firstOrNull()?.let { (packId, s) -> stickerRequest(packId, s.fileName) }
    )
    WidgetPrefs.saveRecentShift(context, widgetId, shift)
    val a = shift.variant == 0
    val layout = when {
      isCarousel -> R.layout.widget_recent_carousel
      isStrip -> if (a) R.layout.widget_recent_strip_shift_a else R.layout.widget_recent_strip_shift_b
      isLarge -> if (a) R.layout.widget_recent_large_shift_a else R.layout.widget_recent_large_shift_b
      else -> if (a) R.layout.widget_recent_shift_a else R.layout.widget_recent_shift_b
    }
    val views = RemoteViews(context.packageName, layout)
    val palette = applyCardBackground(context, views, dims, cfg)
    if (!isStrip) {
      views.setTextColor(R.id.widget_recent_title, palette.primaryText)
    }

    for (i in 0 until slotCount) {
      val id = thumbIds[i]
      val item = if (isCarousel && recent.isNotEmpty()) {
        recent[i % recent.size]
      } else {
        recent.getOrNull(i)
      }
      val bmp = item?.let { (packId, s) ->
        loadThumb(File(StickerPackStore.packDir(context, packId), s.fileName), THUMB_PX)
      }
      if (bmp != null) {
        views.setImageViewBitmap(id, bmp)
      } else {
        views.setImageViewResource(id, android.R.color.transparent)
      }
      if (!isCarousel) {
        views.setViewVisibility(id, if (recent.isEmpty()) View.GONE else View.VISIBLE)
      }
      val request = item?.let { (packId, s) -> stickerRequest(packId, s.fileName) } ?: "packs"
      views.setOnClickPendingIntent(id, openApp(context, request, 7310 + i))
    }

    if (isCarousel) {
      views.setViewVisibility(R.id.widget_flipper, if (recent.isEmpty()) View.GONE else View.VISIBLE)
      views.setInt(R.id.widget_flipper, "setFlipInterval", cfg.interval.millis)
    }
    views.setViewVisibility(R.id.widget_empty, if (recent.isEmpty()) View.VISIBLE else View.GONE)
    if (!isCarousel && !isStrip) {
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

  private fun showcaseViews(
    context: Context,
    widgetId: Int,
    dims: WidgetDimensions,
    packs: List<StickerPackStore.PackRecord>
  ): RemoteViews {
    val cfg = WidgetPrefs.load(context, widgetId)
    val selected = WidgetStats.selectShowcaseStickers(packs, cfg, SHOWCASE_SLIDE_COUNT)
    val isSingle = cfg.showcaseMode == ShowcaseMode.SINGLE || selected.size <= 1
    val isStack = cfg.transition == ShowcaseTransition.STACK
    val layout = when {
      isSingle -> R.layout.widget_showcase_single
      isStack -> R.layout.widget_showcase_stack
      else -> R.layout.widget_showcase_slideshow
    }
    val views = RemoteViews(context.packageName, layout)
    val palette = applyCardBackground(context, views, dims, cfg)

    val label = WidgetStats.showcaseLabel(packs, cfg)
    views.setTextViewText(R.id.widget_showcase_badge, label)
    views.setTextColor(R.id.widget_showcase_badge, palette.primaryText)
    views.setViewVisibility(
      R.id.widget_showcase_badge,
      if (cfg.showHeader && selected.isNotEmpty()) View.VISIBLE else View.GONE
    )
    views.setViewVisibility(R.id.widget_empty, if (selected.isEmpty()) View.VISIBLE else View.GONE)
    views.setOnClickPendingIntent(R.id.widget_empty, openApp(context, "create", 7600 + widgetId))

    if (isSingle) {
      val item = selected.firstOrNull()
      val bmp = item?.let { (packId, s) ->
        loadThumb(File(StickerPackStore.packDir(context, packId), s.fileName), SHOWCASE_PX)
      }
      if (bmp != null) {
        views.setImageViewBitmap(R.id.widget_single_image, bmp)
        views.setViewVisibility(R.id.widget_single_image, View.VISIBLE)
      } else {
        views.setViewVisibility(R.id.widget_single_image, View.GONE)
      }
      val request = item?.let { (packId, s) -> stickerRequest(packId, s.fileName) } ?: "packs"
      views.setOnClickPendingIntent(R.id.widget_root, openApp(context, request, 7610 + widgetId))
      return views
    }

    views.setViewVisibility(R.id.widget_flipper, View.VISIBLE)
    views.setInt(R.id.widget_flipper, "setFlipInterval", cfg.interval.millis)
    if (isStack) {
      views.setInt(R.id.widget_stack_back_0, "setColorFilter", palette.accentLight)
      views.setInt(R.id.widget_stack_back_1, "setColorFilter", palette.accentLight)
    }
    for (i in 0 until SHOWCASE_SLIDE_COUNT) {
      val slideId = slideIds[i]
      tintLoop(views, slideFxIds[i], palette.chart.accent)
      val item = selected[i % selected.size]
      val bmp = loadThumb(File(StickerPackStore.packDir(context, item.first), item.second.fileName), SHOWCASE_PX)
      if (bmp != null) {
        views.setImageViewBitmap(slideId, bmp)
      } else {
        views.setImageViewResource(slideId, android.R.color.transparent)
      }
      val req = stickerRequest(item.first, item.second.fileName)
      views.setOnClickPendingIntent(slideId, openApp(context, req, 7620 + widgetId * 10 + i))
    }
    return views
  }

  private fun catchViews(context: Context, widgetId: Int, dims: WidgetDimensions): RemoteViews {
    val cfg = WidgetPrefs.load(context, widgetId)
    val running = StickerCaptureWatcherService.isRunning
    val layout = when (dims.sizeClass) {
      WidgetSizeClass.COMPACT_1X1 -> R.layout.widget_catch_1x1
      WidgetSizeClass.WIDE_2X1 -> R.layout.widget_catch_2x1
      WidgetSizeClass.SQUARE_2X2 -> R.layout.widget_catch
      WidgetSizeClass.STRIP_4X1, WidgetSizeClass.MEDIUM_4X2, WidgetSizeClass.LARGE_4X3 ->
        R.layout.widget_catch_wide
    }
    val views = RemoteViews(context.packageName, layout)
    val palette = applyCardBackground(
      context,
      views,
      dims,
      cfg,
      defaultAccentSurface = true,
      magneticGlow = running
    )
    views.setViewVisibility(R.id.widget_catch_pulse, if (running) View.VISIBLE else View.GONE)
    views.setImageViewResource(
      R.id.widget_catch_icon,
      if (running) R.drawable.ic_brand_magnet_tilted else R.drawable.ic_brand_magnet_outline
    )

    if (layout == R.layout.widget_catch_1x1) {
      views.setOnClickPendingIntent(R.id.widget_root, toggleCatch(context, 7400 + widgetId))
      return views
    }

    views.setTextColor(R.id.widget_catch_title, palette.primaryText)
    views.setTextColor(R.id.widget_catch_status, palette.secondaryText)
    views.setTextViewText(R.id.widget_catch_status, catchStatus(running, OverlayPrefs.getInbox(context).size))
    views.setTextViewText(R.id.widget_catch_switch, catchSwitchLabel(running))
    views.setInt(
      R.id.widget_catch_switch,
      "setBackgroundResource",
      if (running) R.drawable.widget_catch_switch_on else R.drawable.widget_catch_switch_off
    )
    views.setTextColor(
      R.id.widget_catch_switch,
      if (running) palette.onAccent else palette.accent
    )
    views.setOnClickPendingIntent(R.id.widget_catch_switch, toggleCatch(context, 7400 + widgetId))
    views.setOnClickPendingIntent(R.id.widget_root, toggleCatch(context, 7400 + widgetId))
    if (layout == R.layout.widget_catch) {
      views.setOnClickPendingIntent(R.id.widget_catch_open_app, openApp(context, "create", 7303))
    }
    if (layout == R.layout.widget_catch_wide) {
      views.setOnClickPendingIntent(R.id.widget_action_new, openApp(context, "create", 7305))
      views.setOnClickPendingIntent(R.id.widget_action_packs, openApp(context, "packs", 7306))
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
    val layout = when (dims.sizeClass) {
      WidgetSizeClass.COMPACT_1X1, WidgetSizeClass.WIDE_2X1, WidgetSizeClass.SQUARE_2X2 ->
        R.layout.widget_stats_compact
      WidgetSizeClass.STRIP_4X1, WidgetSizeClass.MEDIUM_4X2 -> R.layout.widget_stats_wide
      WidgetSizeClass.LARGE_4X3 -> R.layout.widget_stats_large
    }
    val views = RemoteViews(context.packageName, layout)
    val palette = applyCardBackground(context, views, dims, cfg)
    views.setImageViewBitmap(
      R.id.widget_stats_donut,
      WidgetCharts.renderDonutRing(snapshot, 400, 400, palette.chart)
    )
    val numberSp = if (layout == R.layout.widget_stats_compact) 46f else 38f
    for ((i, page) in WidgetMotion.rollPages(snapshot).withIndex()) {
      views.setTextViewText(statsNumIds[i], page.value)
      views.setTextViewTextSize(statsNumIds[i], TypedValue.COMPLEX_UNIT_SP, numberSp)
      views.setTextColor(statsNumIds[i], palette.primaryText)
      views.setTextViewText(statsLabelIds[i], page.label)
      views.setTextColor(statsLabelIds[i], palette.secondaryText)
      tintLoop(views, statsFxIds[i], palette.chart.accent)
    }
    views.setContentDescription(
      R.id.widget_root,
      "${snapshot.totalStickers} Sticker, ${snapshot.streakDays} Tage Serie, ${snapshot.weekCount} diese Woche"
    )
    views.setOnClickPendingIntent(R.id.widget_root, openApp(context, "packs", 7320))
    if (layout == R.layout.widget_stats_compact) return views

    val streakText = when {
      snapshot.streakDays >= 2 -> "${snapshot.streakDays} Tage Serie · +${snapshot.todayCount} heute"
      snapshot.todayCount > 0 -> "+${snapshot.todayCount} heute · ${snapshot.weekCount} / 7T"
      snapshot.weekCount > 0 -> "${snapshot.weekCount} diese Woche"
      else -> "${snapshot.totalPacks} Packs bereit"
    }
    views.setTextColor(R.id.widget_stats_streak, palette.accent)
    views.setTextViewText(R.id.widget_stats_streak, streakText)

    val syncText = when {
      snapshot.pendingPacks > 0 -> "${snapshot.pendingPacks} offen"
      snapshot.totalPacks > 0 -> "WhatsApp aktuell"
      else -> "Loslegen"
    }
    views.setTextColor(R.id.widget_stats_meta, palette.secondaryText)
    views.setTextViewText(
      R.id.widget_stats_meta,
      "${snapshot.totalPacks} Packs · ${snapshot.animatedPercent}% animiert · $syncText"
    )
    if (layout == R.layout.widget_stats_wide || layout == R.layout.widget_stats_large) {
      views.setTextColor(R.id.widget_stats_chart_title, palette.primaryText)
      views.setImageViewBitmap(
        R.id.widget_stats_bars,
        WidgetCharts.renderActivityBars(snapshot.dailyActivity, 560, 260, palette.chart)
      )
      views.setImageViewBitmap(
        R.id.widget_stats_split,
        WidgetCharts.renderSplitBar(
          snapshot.animatedCount,
          snapshot.staticCount,
          560,
          64,
          palette.chart
        )
      )
    }
    if (layout == R.layout.widget_stats_large) {
      views.setImageViewBitmap(
        R.id.widget_stats_packs,
        WidgetCharts.renderPackBars(snapshot.topPacks, 760, 280, palette.chart)
      )
    }
    views.setOnClickPendingIntent(R.id.widget_root, openApp(context, "packs", 7320))
    return views
  }

  private fun quickViews(context: Context, widgetId: Int, dims: WidgetDimensions): RemoteViews {
    val cfg = WidgetPrefs.load(context, widgetId)
    val running = StickerCaptureWatcherService.isRunning
    val isMagnet = cfg.action == WidgetAction.MAGNET
    val layout = when (dims.sizeClass) {
      WidgetSizeClass.COMPACT_1X1 -> R.layout.widget_quick_1x1
      WidgetSizeClass.WIDE_2X1, WidgetSizeClass.SQUARE_2X2 -> R.layout.widget_quick_2x2
      WidgetSizeClass.STRIP_4X1, WidgetSizeClass.MEDIUM_4X2, WidgetSizeClass.LARGE_4X3 ->
        R.layout.widget_quick_wide
    }
    val views = RemoteViews(context.packageName, layout)
    val palette = applyCardBackground(
      context,
      views,
      dims,
      cfg,
      defaultAccentSurface = true,
      magneticGlow = isMagnet && running
    )

    if (layout == R.layout.widget_quick_wide) {
      val flow = WidgetMotion.deckFlowFor(dims.shownWidthDp, dims.shownHeightDp)
      for ((kind, id) in deckFlowIds) {
        views.setViewVisibility(id, if (running && kind == flow) View.VISIBLE else View.GONE)
        tintLoop(views, id, palette.chart.accent)
      }
      views.setImageViewResource(
        R.id.widget_quick_magnet_icon,
        if (running) R.drawable.ic_brand_magnet_tilted else R.drawable.ic_brand_magnet_filled
      )
      views.setOnClickPendingIntent(R.id.widget_quick_btn_create, openApp(context, "create", 7330))
      views.setOnClickPendingIntent(R.id.widget_quick_btn_packs, openApp(context, "packs", 7331))
      views.setOnClickPendingIntent(R.id.widget_quick_btn_magnet, toggleCatch(context, 7332))
      return views
    }

    // Plus and packs: particles fly in from every side. Magnet: while on, the big magnet
    // trembles and pulls particles in from the right; while off it rests as an outline.
    val magnetPulling = isMagnet && running
    views.setViewVisibility(R.id.widget_quick_pulse, if (isMagnet) View.GONE else View.VISIBLE)
    views.setViewVisibility(R.id.widget_quick_magnet, if (magnetPulling) View.VISIBLE else View.GONE)
    views.setViewVisibility(R.id.widget_quick_icon, if (magnetPulling) View.GONE else View.VISIBLE)
    tintLoop(views, R.id.widget_quick_pulse, palette.chart.accent)
    tintLoop(views, R.id.widget_quick_magnet, palette.chart.accent)
    val iconRes = when (cfg.action) {
      WidgetAction.CREATE -> R.drawable.ic_widget_plus
      WidgetAction.PACKS -> R.drawable.ic_widget_packs
      WidgetAction.MAGNET -> R.drawable.ic_brand_magnet_outline
    }
    views.setImageViewResource(R.id.widget_quick_icon, iconRes)
    val description = if (isMagnet) {
      "${cfg.action.label}: ${catchStatus(running, OverlayPrefs.getInbox(context).size)}"
    } else {
      cfg.action.label
    }
    views.setContentDescription(R.id.widget_root, description)

    val click = when (cfg.action) {
      WidgetAction.CREATE -> openApp(context, "create", 7500 + widgetId)
      WidgetAction.PACKS -> openApp(context, "packs", 7500 + widgetId)
      WidgetAction.MAGNET -> toggleCatch(context, 7500 + widgetId)
    }
    views.setOnClickPendingIntent(R.id.widget_root, click)
    return views
  }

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
