package com.frieb.wasticker

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.text.TextUtils
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.widgets.Config
import com.frieb.wasticker.widgets.ShowcaseMode
import com.frieb.wasticker.widgets.ShowcaseTransition
import com.frieb.wasticker.widgets.SlideshowInterval
import com.frieb.wasticker.widgets.WidgetAccent
import com.frieb.wasticker.widgets.WidgetAction
import com.frieb.wasticker.widgets.WidgetBackground
import com.frieb.wasticker.widgets.WidgetCorner
import com.frieb.wasticker.widgets.WidgetOpacity
import com.frieb.wasticker.widgets.WidgetPrefs
import com.frieb.wasticker.widgets.WidgetTheme
import java.io.File
import java.util.concurrent.Executors

/**
 * Interactive native customization studio for all Instant-Sticker homescreen widgets.
 * Renders a live Canvas preview card and adapts sections to QuickActionWidget and
 * StickerShowcaseWidget without React Native boot delay.
 */
class WidgetConfigActivity : Activity() {
  private data class StickerThumbItem(
    val packId: String,
    val fileName: String,
    val bitmap: Bitmap
  )

  private data class PackChipInfo(
    val id: String,
    val name: String,
    val realCount: Int
  )

  private val executor = Executors.newSingleThreadExecutor()

  private var widgetId = AppWidgetManager.INVALID_APPWIDGET_ID
  private var isQuickAction = false
  private var isShowcase = false
  private var isCatch = false
  private var isStats = false

  private var selectedTheme = WidgetTheme.SYSTEM
  private var selectedAccent = WidgetAccent.ORANGE
  private var selectedCorner = WidgetCorner.ROUND
  private var selectedOpacity = WidgetOpacity.SOLID
  private var selectedAction = WidgetAction.CREATE
  private var selectedShowcaseMode = ShowcaseMode.ALL
  private val selectedPackIds = mutableSetOf<String>()
  private var selectedSinglePackId: String? = null
  private var selectedSingleFileName: String? = null
  private var selectedInterval = SlideshowInterval.NORMAL
  private var selectedTransition = ShowcaseTransition.MAGNET
  private var showHeader = true

  private val themeButtons = mutableMapOf<WidgetTheme, TextView>()
  private val accentButtons = mutableMapOf<WidgetAccent, TextView>()
  private val cornerButtons = mutableMapOf<WidgetCorner, TextView>()
  private val opacityButtons = mutableMapOf<WidgetOpacity, TextView>()
  private val actionButtons = mutableMapOf<WidgetAction, TextView>()
  private val showcaseModeButtons = mutableMapOf<ShowcaseMode, TextView>()
  private val intervalButtons = mutableMapOf<SlideshowInterval, TextView>()
  private val transitionButtons = mutableMapOf<ShowcaseTransition, TextView>()
  private val headerButtons = mutableMapOf<Boolean, TextView>()
  private val packChipButtons = mutableMapOf<String, TextView>()
  private val stickerTileFrames = mutableMapOf<Pair<String, String>, FrameLayout>()
  private val loadedThumbs = mutableMapOf<Pair<String, String>, Bitmap>()

  private var firstAvailableThumb: Bitmap? = null
  private lateinit var previewBgView: ImageView
  private lateinit var previewIconView: ImageView
  private lateinit var previewStickerView: ImageView
  private lateinit var previewTitleView: TextView
  private lateinit var previewSubtitleView: TextView
  private lateinit var previewTextBox: LinearLayout
  private lateinit var saveButton: TextView

  private var packSectionCard: LinearLayout? = null
  private var packChipsContainer: LinearLayout? = null
  private var singleSectionCard: LinearLayout? = null
  private var stickerGridContainer: LinearLayout? = null
  private var intervalSectionCard: LinearLayout? = null
  private var transitionSectionCard: LinearLayout? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    setResult(RESULT_CANCELED)
    widgetId = intent?.extras?.getInt(
      AppWidgetManager.EXTRA_APPWIDGET_ID,
      AppWidgetManager.INVALID_APPWIDGET_ID
    ) ?: AppWidgetManager.INVALID_APPWIDGET_ID
    if (widgetId == AppWidgetManager.INVALID_APPWIDGET_ID) {
      finish()
      return
    }

    val existing = WidgetPrefs.load(this, widgetId)
    selectedTheme = existing.theme
    selectedAccent = existing.accent
    selectedCorner = existing.corner
    selectedOpacity = existing.opacity
    selectedAction = existing.action
    selectedShowcaseMode = existing.showcaseMode
    selectedPackIds.clear()
    selectedPackIds.addAll(existing.packIds)
    selectedSinglePackId = existing.singlePackId
    selectedSingleFileName = existing.singleFileName
    selectedInterval = existing.interval
    selectedTransition = existing.transition
    showHeader = existing.showHeader

    val info = AppWidgetManager.getInstance(this).getAppWidgetInfo(widgetId)
    val providerName = info?.provider?.className
    isQuickAction = providerName == QuickActionWidget::class.java.name
    isShowcase = providerName?.endsWith("StickerShowcaseWidget") == true
    isCatch = providerName == StickerCatchWidget::class.java.name
    isStats = providerName == StickerStatsWidget::class.java.name

    setContentView(buildUi())
    refreshUi()

    if (isShowcase) {
      loadShowcaseDataAsync()
    }
  }

  override fun onDestroy() {
    executor.shutdownNow()
    super.onDestroy()
  }

  private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

  private fun isDark(): Boolean =
    (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
      Configuration.UI_MODE_NIGHT_YES

  private fun defaultAccentSurface(): Boolean = isCatch || isQuickAction

  private fun currentConfig(): Config = Config(
    theme = selectedTheme,
    accent = selectedAccent,
    corner = selectedCorner,
    opacity = selectedOpacity,
    action = selectedAction,
    showcaseMode = selectedShowcaseMode,
    packIds = selectedPackIds.toSet(),
    singlePackId = selectedSinglePackId,
    singleFileName = selectedSingleFileName,
    interval = selectedInterval,
    showHeader = showHeader,
    transition = selectedTransition
  )

  private fun buildUi(): ScrollView {
    val dark = isDark()
    val bgColor = Color.parseColor(if (dark) "#141414" else "#EAEAEA")
    val cardColor = Color.parseColor(if (dark) "#222222" else "#FFFFFF")
    val textPrimary = Color.parseColor(if (dark) "#F2F2F2" else "#252525")
    val textSecondary = Color.parseColor(if (dark) "#9A9A9A" else "#5C5C5C")

    val scroll = ScrollView(this).apply {
      setBackgroundColor(bgColor)
      isFillViewport = true
    }
    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dp(20), dp(40), dp(20), dp(32))
    }

    root.addView(
      TextView(this).apply {
        text = getString(R.string.widget_config_title)
        textSize = 24f
        typeface = Typeface.DEFAULT_BOLD
        setTextColor(textPrimary)
      }
    )
    root.addView(
      TextView(this).apply {
        text = "Design und Inhalt lassen sich jederzeit anpassen."
        textSize = 14f
        setTextColor(textSecondary)
        setPadding(0, dp(4), 0, dp(16))
      }
    )

    root.addView(buildPreviewStage(dark))
    root.addView(buildThemeSection(cardColor, textSecondary))
    root.addView(buildAccentSection(cardColor, textSecondary))
    root.addView(buildCornerSection(cardColor, textSecondary))
    root.addView(buildOpacitySection(cardColor, textSecondary))

    if (isQuickAction) {
      root.addView(buildActionSection(cardColor, textSecondary))
    }

    if (isShowcase) {
      root.addView(buildShowcaseModeSection(cardColor, textSecondary))
      val packsCard = buildPackSelectionSection(cardColor, textSecondary)
      packSectionCard = packsCard
      root.addView(packsCard)

      val singleCard = buildSingleStickerSection(cardColor, textSecondary)
      singleSectionCard = singleCard
      root.addView(singleCard)

      val intervalCard = buildIntervalSection(cardColor, textSecondary)
      intervalSectionCard = intervalCard
      root.addView(intervalCard)

      val transitionCard = buildTransitionSection(cardColor, textSecondary)
      transitionSectionCard = transitionCard
      root.addView(transitionCard)

      root.addView(buildShowHeaderSection(cardColor, textSecondary))
    }

    saveButton = TextView(this).apply {
      text = "Übernehmen"
      textSize = 16f
      typeface = Typeface.DEFAULT_BOLD
      setTextColor(Color.WHITE)
      gravity = Gravity.CENTER
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        dp(52)
      ).apply { topMargin = dp(12) }
      setOnClickListener { saveAndFinish() }
    }
    root.addView(saveButton)
    scroll.addView(root)
    return scroll
  }

  private fun buildPreviewStage(dark: Boolean): FrameLayout {
    val stage = FrameLayout(this).apply {
      background = GradientDrawable(
        GradientDrawable.Orientation.TL_BR,
        if (dark) {
          intArrayOf(Color.parseColor("#2A223D"), Color.parseColor("#182B3A"))
        } else {
          intArrayOf(Color.parseColor("#D8E2F8"), Color.parseColor("#F4DCE2"))
        }
      ).apply {
        cornerRadius = dp(24).toFloat()
      }
      setPadding(dp(16), dp(20), dp(16), dp(20))
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT
      ).apply { bottomMargin = dp(16) }
    }

    val cardFrame = FrameLayout(this).apply {
      layoutParams = FrameLayout.LayoutParams(dp(200), dp(130), Gravity.CENTER)
    }

    previewBgView = ImageView(this).apply {
      scaleType = ImageView.ScaleType.FIT_XY
      layoutParams = FrameLayout.LayoutParams(
        FrameLayout.LayoutParams.MATCH_PARENT,
        FrameLayout.LayoutParams.MATCH_PARENT
      )
    }
    cardFrame.addView(previewBgView)

    val overlay = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setPadding(dp(14), dp(10), dp(14), dp(10))
      layoutParams = FrameLayout.LayoutParams(
        FrameLayout.LayoutParams.MATCH_PARENT,
        FrameLayout.LayoutParams.MATCH_PARENT
      )
    }

    previewIconView = ImageView(this).apply {
      scaleType = ImageView.ScaleType.FIT_CENTER
      layoutParams = LinearLayout.LayoutParams(dp(36), dp(36)).apply {
        bottomMargin = dp(6)
      }
    }
    overlay.addView(previewIconView)

    previewStickerView = ImageView(this).apply {
      scaleType = ImageView.ScaleType.FIT_CENTER
      visibility = View.GONE
      layoutParams = LinearLayout.LayoutParams(dp(64), dp(64)).apply {
        bottomMargin = dp(4)
      }
    }
    overlay.addView(previewStickerView)

    previewTextBox = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT
      )
    }
    previewTitleView = TextView(this).apply {
      textSize = 15f
      typeface = Typeface.DEFAULT_BOLD
      gravity = Gravity.CENTER
      maxLines = 1
      ellipsize = TextUtils.TruncateAt.END
    }
    previewSubtitleView = TextView(this).apply {
      textSize = 12f
      gravity = Gravity.CENTER
      maxLines = 1
      ellipsize = TextUtils.TruncateAt.END
    }
    previewTextBox.addView(previewTitleView)
    previewTextBox.addView(previewSubtitleView)
    overlay.addView(previewTextBox)

    cardFrame.addView(overlay)
    stage.addView(cardFrame)
    return stage
  }

  private fun buildThemeSection(cardColor: Int, labelColor: Int): LinearLayout {
    val card = sectionCard(cardColor, "Design-Stil", labelColor)
    val themes = WidgetTheme.entries
    for (rowStart in themes.indices step 3) {
      val row = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL
        layoutParams = LinearLayout.LayoutParams(
          LinearLayout.LayoutParams.MATCH_PARENT,
          LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply {
          if (rowStart + 3 < themes.size) bottomMargin = dp(8)
        }
      }
      for (col in 0 until 3) {
        val theme = themes.getOrNull(rowStart + col) ?: continue
        val btn = compactPillButton(theme.label, col < 2) {
          selectedTheme = theme
          refreshUi()
        }
        themeButtons[theme] = btn
        row.addView(btn)
      }
      card.addView(row)
    }
    return card
  }

  private fun buildAccentSection(cardColor: Int, labelColor: Int): LinearLayout {
    val card = sectionCard(cardColor, "Akzentfarbe", labelColor)
    val scroller = HorizontalScrollView(this).apply {
      isHorizontalScrollBarEnabled = false
      overScrollMode = View.OVER_SCROLL_NEVER
    }
    val row = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      setPadding(dp(2), dp(4), dp(2), dp(4))
    }
    val entries = WidgetAccent.entries
    for ((index, accent) in entries.withIndex()) {
      val swatch = TextView(this).apply {
        textSize = 16f
        typeface = Typeface.DEFAULT_BOLD
        gravity = Gravity.CENTER
        contentDescription = accent.label
        layoutParams = LinearLayout.LayoutParams(dp(40), dp(40)).apply {
          if (index < entries.lastIndex) rightMargin = dp(10)
        }
        setOnClickListener {
          selectedAccent = accent
          refreshUi()
        }
      }
      accentButtons[accent] = swatch
      row.addView(swatch)
    }
    scroller.addView(row)
    card.addView(scroller)
    return card
  }

  private fun buildCornerSection(cardColor: Int, labelColor: Int): LinearLayout {
    val card = sectionCard(cardColor, "Rundung", labelColor)
    val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
    val entries = WidgetCorner.entries
    for ((index, corner) in entries.withIndex()) {
      val btn = compactPillButton(corner.label, index < entries.lastIndex) {
        selectedCorner = corner
        refreshUi()
      }
      cornerButtons[corner] = btn
      row.addView(btn)
    }
    card.addView(row)
    return card
  }

  private fun buildOpacitySection(cardColor: Int, labelColor: Int): LinearLayout {
    val card = sectionCard(cardColor, "Deckkraft", labelColor)
    val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
    val entries = WidgetOpacity.entries
    for ((index, opacity) in entries.withIndex()) {
      val btn = compactPillButton(opacity.label, index < entries.lastIndex) {
        selectedOpacity = opacity
        refreshUi()
      }
      opacityButtons[opacity] = btn
      row.addView(btn)
    }
    card.addView(row)
    return card
  }

  private fun buildActionSection(cardColor: Int, labelColor: Int): LinearLayout {
    val card = sectionCard(cardColor, "Button-Aktion", labelColor)
    val entries = WidgetAction.entries
    for ((index, action) in entries.withIndex()) {
      val btn = fullChoiceButton(action.label, index < entries.lastIndex) {
        selectedAction = action
        refreshUi()
      }
      actionButtons[action] = btn
      card.addView(btn)
    }
    return card
  }

  private fun buildShowcaseModeSection(cardColor: Int, labelColor: Int): LinearLayout {
    val card = sectionCard(cardColor, "Inhalt / Modus", labelColor)
    val entries = ShowcaseMode.entries
    for ((index, mode) in entries.withIndex()) {
      val btn = fullChoiceButton(mode.label, index < entries.lastIndex) {
        selectedShowcaseMode = mode
        refreshUi()
      }
      showcaseModeButtons[mode] = btn
      card.addView(btn)
    }
    return card
  }

  private fun buildPackSelectionSection(cardColor: Int, labelColor: Int): LinearLayout {
    val card = sectionCard(cardColor, "Packs auswählen", labelColor)
    val container = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
    container.addView(emptyHintView("Packs werden geladen…"))
    packChipsContainer = container
    card.addView(container)
    return card
  }

  private fun buildSingleStickerSection(cardColor: Int, labelColor: Int): LinearLayout {
    val card = sectionCard(cardColor, "Sticker auswählen", labelColor)
    val container = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
    container.addView(emptyHintView("Sticker werden geladen…"))
    stickerGridContainer = container
    card.addView(container)
    return card
  }

  private fun buildIntervalSection(cardColor: Int, labelColor: Int): LinearLayout {
    val card = sectionCard(cardColor, "Slideshow-Tempo", labelColor)
    val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
    val entries = SlideshowInterval.entries
    for ((index, interval) in entries.withIndex()) {
      val btn = compactPillButton(interval.label, index < entries.lastIndex) {
        selectedInterval = interval
        refreshUi()
      }
      intervalButtons[interval] = btn
      row.addView(btn)
    }
    card.addView(row)
    return card
  }

  private fun buildTransitionSection(cardColor: Int, labelColor: Int): LinearLayout {
    val card = sectionCard(cardColor, "Wechsel", labelColor)
    val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
    val entries = ShowcaseTransition.entries
    for ((index, transition) in entries.withIndex()) {
      val btn = compactPillButton(transition.label, index < entries.lastIndex) {
        selectedTransition = transition
        refreshUi()
      }
      transitionButtons[transition] = btn
      row.addView(btn)
    }
    card.addView(row)
    return card
  }

  private fun buildShowHeaderSection(cardColor: Int, labelColor: Int): LinearLayout {
    val card = sectionCard(cardColor, "Titel anzeigen", labelColor)
    val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
    val onBtn = compactPillButton("An", hasRightGap = true) {
      showHeader = true
      refreshUi()
    }
    val offBtn = compactPillButton("Aus", hasRightGap = false) {
      showHeader = false
      refreshUi()
    }
    headerButtons[true] = onBtn
    headerButtons[false] = offBtn
    row.addView(onBtn)
    row.addView(offBtn)
    card.addView(row)
    return card
  }

  private fun sectionCard(cardColor: Int, title: String, labelColor: Int): LinearLayout {
    val card = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dp(16), dp(14), dp(16), dp(14))
      background = pillDrawable(cardColor, dp(22).toFloat())
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT
      ).apply { bottomMargin = dp(12) }
    }
    card.addView(
      TextView(this).apply {
        text = title.uppercase()
        textSize = 11f
        typeface = Typeface.DEFAULT_BOLD
        setTextColor(labelColor)
        setPadding(dp(2), 0, 0, dp(10))
      }
    )
    return card
  }

  private fun compactPillButton(label: String, hasRightGap: Boolean, onClick: () -> Unit): TextView =
    TextView(this).apply {
      text = label
      textSize = 13f
      typeface = Typeface.DEFAULT_BOLD
      gravity = Gravity.CENTER
      maxLines = 1
      ellipsize = TextUtils.TruncateAt.END
      setPadding(dp(6), dp(10), dp(6), dp(10))
      layoutParams = LinearLayout.LayoutParams(0, dp(40), 1f).apply {
        if (hasRightGap) rightMargin = dp(6)
      }
      setOnClickListener { onClick() }
    }

  private fun fullChoiceButton(label: String, hasBottomGap: Boolean, onClick: () -> Unit): TextView =
    TextView(this).apply {
      text = label
      textSize = 14f
      typeface = Typeface.DEFAULT_BOLD
      gravity = Gravity.CENTER_VERTICAL
      maxLines = 1
      ellipsize = TextUtils.TruncateAt.END
      setPadding(dp(14), dp(10), dp(14), dp(10))
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        dp(44)
      ).apply {
        if (hasBottomGap) bottomMargin = dp(6)
      }
      setOnClickListener { onClick() }
    }

  private fun emptyHintView(message: String): TextView =
    TextView(this).apply {
      text = message
      textSize = 13f
      setTextColor(Color.parseColor(if (isDark()) "#9A9A9A" else "#5C5C5C"))
      setPadding(dp(4), dp(6), dp(4), dp(6))
    }

  private fun pillDrawable(
    color: Int,
    radiusPx: Float,
    strokeWidthPx: Int = 0,
    strokeColor: Int = Color.TRANSPARENT
  ): GradientDrawable =
    GradientDrawable().apply {
      setColor(color)
      cornerRadius = radiusPx
      if (strokeWidthPx > 0) setStroke(strokeWidthPx, strokeColor)
    }

  private fun loadShowcaseDataAsync() {
    val app = applicationContext
    executor.execute {
      val packs = try {
        StickerPackStore.loadPacks(app)
      } catch (_: Exception) {
        mutableListOf()
      }
      val packInfos = packs.map { pack ->
        PackChipInfo(
          id = pack.identifier,
          name = pack.name,
          realCount = pack.stickers.count { !it.isPlaceholder }
        )
      }
      val stickerEntries = packs
        .flatMap { pack ->
          pack.stickers
            .filter { !it.isPlaceholder }
            .map { entry -> Triple(pack.identifier, entry.fileName, entry.createdAt) }
        }
        .sortedByDescending { it.third }

      val thumbs = mutableListOf<StickerThumbItem>()
      for ((packId, fileName, _) in stickerEntries) {
        if (isFinishing || isDestroyed) return@execute
        val file = File(StickerPackStore.packDir(app, packId), fileName)
        val bmp = decodeThumb(file) ?: continue
        thumbs.add(StickerThumbItem(packId, fileName, bmp))
      }

      runOnUiThread {
        if (isFinishing || isDestroyed) return@runOnUiThread
        loadedThumbs.clear()
        for (item in thumbs) {
          loadedThumbs[item.packId to item.fileName] = item.bitmap
        }
        firstAvailableThumb = thumbs.firstOrNull()?.bitmap
        populatePackChips(packInfos)
        populateStickerGrid(thumbs)
        refreshUi()
      }
    }
  }

  private fun decodeThumb(file: File): Bitmap? {
    if (!file.exists()) return null
    return try {
      val opts = BitmapFactory.Options().apply { inSampleSize = 4 }
      BitmapFactory.decodeFile(file.absolutePath, opts)
    } catch (_: Exception) {
      null
    }
  }

  private fun populatePackChips(packs: List<PackChipInfo>) {
    val container = packChipsContainer ?: return
    container.removeAllViews()
    packChipButtons.clear()

    if (packs.isEmpty()) {
      container.addView(emptyHintView("Noch keine Sticker-Packs vorhanden."))
      return
    }

    for (rowStart in packs.indices step 2) {
      val row = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL
        layoutParams = LinearLayout.LayoutParams(
          LinearLayout.LayoutParams.MATCH_PARENT,
          LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply {
          if (rowStart + 2 < packs.size) bottomMargin = dp(8)
        }
      }
      for (col in 0 until 2) {
        val info = packs.getOrNull(rowStart + col)
        if (info == null) {
          row.addView(
            View(this).apply {
              layoutParams = LinearLayout.LayoutParams(0, dp(40), 1f)
            }
          )
          continue
        }
        val chip = compactPillButton("${info.name} (${info.realCount})", col == 0) {
          if (!selectedPackIds.add(info.id)) {
            selectedPackIds.remove(info.id)
          }
          refreshUi()
        }
        packChipButtons[info.id] = chip
        row.addView(chip)
      }
      container.addView(row)
    }
  }

  private fun populateStickerGrid(thumbs: List<StickerThumbItem>) {
    val container = stickerGridContainer ?: return
    container.removeAllViews()
    stickerTileFrames.clear()

    if (thumbs.isEmpty()) {
      container.addView(emptyHintView("Noch keine Sticker vorhanden."))
      return
    }

    val tileSize = dp(68)
    for (rowStart in thumbs.indices step 4) {
      val row = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_HORIZONTAL
        layoutParams = LinearLayout.LayoutParams(
          LinearLayout.LayoutParams.MATCH_PARENT,
          LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply {
          if (rowStart + 4 < thumbs.size) bottomMargin = dp(8)
        }
      }
      for (col in 0 until 4) {
        val item = thumbs.getOrNull(rowStart + col)
        val cell = FrameLayout(this).apply {
          layoutParams = LinearLayout.LayoutParams(0, tileSize, 1f).apply {
            if (col < 3) rightMargin = dp(8)
          }
        }
        if (item != null) {
          val frame = FrameLayout(this).apply {
            layoutParams = FrameLayout.LayoutParams(tileSize, tileSize, Gravity.CENTER)
            setPadding(dp(4), dp(4), dp(4), dp(4))
            setOnClickListener {
              selectedSinglePackId = item.packId
              selectedSingleFileName = item.fileName
              refreshUi()
            }
          }
          val image = ImageView(this).apply {
            setImageBitmap(item.bitmap)
            scaleType = ImageView.ScaleType.FIT_CENTER
            layoutParams = FrameLayout.LayoutParams(
              FrameLayout.LayoutParams.MATCH_PARENT,
              FrameLayout.LayoutParams.MATCH_PARENT
            )
          }
          frame.addView(image)
          stickerTileFrames[item.packId to item.fileName] = frame
          cell.addView(frame)
        }
        row.addView(cell)
      }
      container.addView(row)
    }
  }

  private fun refreshUi() {
    refreshSelectionStyles()
    refreshShowcaseVisibility()
    refreshLivePreview()
  }

  private fun refreshSelectionStyles() {
    val dark = isDark()
    val idleBg = Color.parseColor(if (dark) "#2E2E2E" else "#F2F2F2")
    val idleText = Color.parseColor(if (dark) "#F2F2F2" else "#252525")
    val accentColor = Color.parseColor(selectedAccent.colorHex)
    val activeBg = if (dark && selectedAccent == WidgetAccent.GRAPHITE) {
      Color.parseColor("#444444")
    } else {
      accentColor
    }
    val pillRadius = dp(12).toFloat()

    fun applyPill(btn: TextView, active: Boolean) {
      val strokeColor = if (active && dark && selectedAccent == WidgetAccent.GRAPHITE) {
        Color.parseColor("#8A8A8A")
      } else {
        Color.TRANSPARENT
      }
      btn.background = pillDrawable(
        color = if (active) activeBg else idleBg,
        radiusPx = pillRadius,
        strokeWidthPx = if (strokeColor != Color.TRANSPARENT) dp(1) else 0,
        strokeColor = strokeColor
      )
      btn.setTextColor(if (active) Color.WHITE else idleText)
    }

    for ((theme, btn) in themeButtons) applyPill(btn, theme == selectedTheme)
    for ((corner, btn) in cornerButtons) applyPill(btn, corner == selectedCorner)
    for ((opacity, btn) in opacityButtons) applyPill(btn, opacity == selectedOpacity)
    for ((action, btn) in actionButtons) applyPill(btn, action == selectedAction)
    for ((mode, btn) in showcaseModeButtons) applyPill(btn, mode == selectedShowcaseMode)
    for ((interval, btn) in intervalButtons) applyPill(btn, interval == selectedInterval)
    for ((transition, btn) in transitionButtons) applyPill(btn, transition == selectedTransition)
    for ((flag, btn) in headerButtons) applyPill(btn, flag == showHeader)
    for ((packId, btn) in packChipButtons) applyPill(btn, packId in selectedPackIds)

    val ringColor = if (dark) Color.WHITE else Color.parseColor("#1D1D1D")
    for ((accent, swatch) in accentButtons) {
      val active = accent == selectedAccent
      val swatchFill = Color.parseColor(accent.colorHex)
      swatch.background = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setColor(swatchFill)
        if (active) {
          setStroke(dp(3), ringColor)
        } else if (dark && accent == WidgetAccent.GRAPHITE) {
          setStroke(dp(1), Color.parseColor("#666666"))
        }
      }
      swatch.text = if (active) "✓" else ""
      swatch.setTextColor(Color.WHITE)
    }

    val tileIdleBg = Color.parseColor(if (dark) "#2B2B2B" else "#F4F4F4")
    val tileRadius = dp(14).toFloat()
    val selectedBorderColor = Color.parseColor("#FF6117")
    for ((key, frame) in stickerTileFrames) {
      val active = key.first == selectedSinglePackId && key.second == selectedSingleFileName
      frame.background = pillDrawable(
        color = tileIdleBg,
        radiusPx = tileRadius,
        strokeWidthPx = if (active) dp(3) else 0,
        strokeColor = if (active) selectedBorderColor else Color.TRANSPARENT
      )
    }

    saveButton.background = pillDrawable(
      color = activeBg,
      radiusPx = 999f,
      strokeWidthPx = if (dark && selectedAccent == WidgetAccent.GRAPHITE) dp(1) else 0,
      strokeColor = Color.parseColor("#8A8A8A")
    )
  }

  private fun refreshShowcaseVisibility() {
    if (!isShowcase) return
    packSectionCard?.visibility =
      if (selectedShowcaseMode == ShowcaseMode.PACKS) View.VISIBLE else View.GONE
    singleSectionCard?.visibility =
      if (selectedShowcaseMode == ShowcaseMode.SINGLE) View.VISIBLE else View.GONE
    val slideshow = selectedShowcaseMode == ShowcaseMode.ALL || selectedShowcaseMode == ShowcaseMode.PACKS
    intervalSectionCard?.visibility = if (slideshow) View.VISIBLE else View.GONE
    transitionSectionCard?.visibility = if (slideshow) View.VISIBLE else View.GONE
  }

  private fun refreshLivePreview() {
    val cfg = currentConfig()
    val dark = isDark()
    val defaultAccent = defaultAccentSurface()
    val magneticGlow = isCatch || (isQuickAction && selectedAction == WidgetAction.MAGNET)

    val cardBitmap = WidgetBackground.renderCard(
      widthPx = dp(200),
      heightPx = dp(130),
      density = resources.displayMetrics.density,
      config = cfg,
      isNight = dark,
      defaultAccentSurface = defaultAccent,
      magneticGlow = magneticGlow
    )
    previewBgView.setImageBitmap(cardBitmap)

    val palette = WidgetBackground.resolvePalette(cfg, dark, defaultAccent)
    val resolvedTheme = WidgetBackground.resolveTheme(cfg.theme, dark, defaultAccent)
    val iconTint = if (resolvedTheme == WidgetTheme.ACCENT) palette.onAccent else palette.accent

    previewTitleView.setTextColor(palette.primaryText)
    previewSubtitleView.setTextColor(palette.secondaryText)

    if (isShowcase) {
      val selectedThumb = when {
        selectedShowcaseMode == ShowcaseMode.SINGLE &&
          selectedSinglePackId != null &&
          selectedSingleFileName != null ->
          loadedThumbs[selectedSinglePackId!! to selectedSingleFileName!!]
        selectedShowcaseMode == ShowcaseMode.PACKS && selectedPackIds.isNotEmpty() ->
          loadedThumbs.entries.firstOrNull { it.key.first in selectedPackIds }?.value
        else -> null
      } ?: firstAvailableThumb

      if (selectedThumb != null) {
        previewIconView.visibility = View.GONE
        previewStickerView.visibility = View.VISIBLE
        previewStickerView.setImageBitmap(selectedThumb)
        val size = dp(if (showHeader) 62 else 96)
        previewStickerView.layoutParams = LinearLayout.LayoutParams(size, size).apply {
          bottomMargin = if (showHeader) dp(4) else 0
        }
      } else {
        previewStickerView.visibility = View.GONE
        previewIconView.visibility = View.VISIBLE
        previewIconView.setImageResource(R.drawable.ic_widget_packs)
        previewIconView.setColorFilter(iconTint)
      }

      previewTextBox.visibility = if (showHeader) View.VISIBLE else View.GONE
      previewTitleView.text = when (selectedShowcaseMode) {
        ShowcaseMode.ALL -> "Sticker-Showcase"
        ShowcaseMode.PACKS -> "Ausgewählte Packs"
        ShowcaseMode.SINGLE -> "Lieblings-Sticker"
      }
      previewSubtitleView.text = when (selectedShowcaseMode) {
        ShowcaseMode.ALL -> "Alle Sticker · ${selectedInterval.label}"
        ShowcaseMode.PACKS -> "${selectedPackIds.size} Packs · ${selectedInterval.label}"
        ShowcaseMode.SINGLE -> "Fester Sticker"
      }
      return
    }

    previewStickerView.visibility = View.GONE
    previewIconView.visibility = View.VISIBLE
    previewTextBox.visibility = View.VISIBLE

    when {
      isQuickAction -> {
        val iconRes = when (selectedAction) {
          WidgetAction.CREATE -> R.drawable.ic_widget_plus
          WidgetAction.PACKS -> R.drawable.ic_widget_packs
          WidgetAction.MAGNET -> R.drawable.ic_brand_magnet_filled
        }
        previewIconView.setImageResource(iconRes)
        previewIconView.setColorFilter(iconTint)
        previewTitleView.text = selectedAction.label
        previewSubtitleView.text = when (selectedAction) {
          WidgetAction.CREATE -> "Foto, GIF oder Video"
          WidgetAction.PACKS -> "Alle Sticker-Packs"
          WidgetAction.MAGNET -> "Schnell umschalten"
        }
      }
      isCatch -> {
        previewIconView.setImageResource(R.drawable.ic_brand_magnet_filled)
        previewIconView.setColorFilter(iconTint)
        previewTitleView.text = "Sticker-Magnet"
        previewSubtitleView.text = "An · Schnellstart"
      }
      isStats -> {
        previewIconView.setImageResource(R.drawable.ic_widget_packs)
        previewIconView.setColorFilter(iconTint)
        previewTitleView.text = "Statistik"
        previewSubtitleView.text = "Packs & Aktivität"
      }
      else -> {
        previewIconView.setImageResource(R.drawable.ic_widget_packs)
        previewIconView.setColorFilter(iconTint)
        previewTitleView.text = "Letzte Sticker"
        previewSubtitleView.text = "Schnellzugriff"
      }
    }
  }

  private fun saveAndFinish() {
    WidgetPrefs.save(this, widgetId, currentConfig())
    StickerWidgets.updateAll(this)
    val result = Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId)
    setResult(RESULT_OK, result)
    finish()
  }
}
