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
import androidx.core.os.BundleCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.widgets.Config
import com.frieb.wasticker.widgets.MAX_WIDGET_RADIUS_DP
import com.frieb.wasticker.widgets.RecentWidgetView
import com.frieb.wasticker.widgets.ShowcaseMode
import com.frieb.wasticker.widgets.ShowcaseTransition
import com.frieb.wasticker.widgets.SlideshowInterval
import com.frieb.wasticker.widgets.StatsWidgetView
import com.frieb.wasticker.widgets.WidgetAccent
import com.frieb.wasticker.widgets.WidgetAction
import com.frieb.wasticker.widgets.WidgetBackground
import com.frieb.wasticker.widgets.WidgetColorEditor
import com.frieb.wasticker.widgets.WidgetCorner
import com.frieb.wasticker.widgets.WidgetOpacity
import com.frieb.wasticker.widgets.WidgetPrefs
import com.frieb.wasticker.widgets.WidgetSliderRow
import com.frieb.wasticker.widgets.WidgetTheme
import java.io.File
import java.util.concurrent.Executors
import kotlin.math.roundToInt

/**
 * Interactive native customization studio for all Instant-Sticker homescreen widgets.
 * Renders a live Canvas preview card and adapts sections to QuickActionWidget and
 * StickerShowcaseWidget without React Native boot delay.
 */
class WidgetConfigActivity : Activity() {
  private companion object {
    const val DRAFT_KEY = "widget_config_draft"
    const val PREVIEW_WIDTH = 200
    const val PREVIEW_HEIGHT = 130
  }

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
  private var isRecent = false
  private var fixedAction: WidgetAction? = null

  private var selectedTheme = WidgetTheme.SYSTEM
  private var selectedAccent = WidgetAccent.ORANGE
  private var selectedCorner = WidgetCorner.ROUND
  private var selectedOpacity = WidgetOpacity.SOLID
  private var customAccentHex: String? = null
  private var cornerRadiusDp: Int? = null
  private var opacityPercent: Int? = null
  private var recentViews = setOf(RecentWidgetView.GRID)
  private var statsViews = setOf(StatsWidgetView.OVERVIEW)
  private var slideshowEnabled = true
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
  private val actionButtons = mutableMapOf<WidgetAction, TextView>()
  private val showcaseModeButtons = mutableMapOf<ShowcaseMode, TextView>()
  private val intervalButtons = mutableMapOf<SlideshowInterval, TextView>()
  private val transitionButtons = mutableMapOf<ShowcaseTransition, TextView>()
  private val slideshowButtons = mutableMapOf<Boolean, TextView>()
  private val viewChoiceButtons = mutableListOf<Pair<TextView, () -> Boolean>>()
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
  private lateinit var colorEditor: WidgetColorEditor
  private lateinit var customColorButton: TextView
  private var previewScheduled = false

  private var packSectionCard: LinearLayout? = null
  private var packChipsContainer: LinearLayout? = null
  private var singleSectionCard: LinearLayout? = null
  private var stickerGridContainer: LinearLayout? = null
  private var intervalSectionCard: LinearLayout? = null
  private var slideshowSectionCard: LinearLayout? = null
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

    val info = AppWidgetManager.getInstance(this).getAppWidgetInfo(widgetId)
    if (info?.provider?.packageName != packageName) {
      finish()
      return
    }
    val providerName = info.provider.className
    fixedAction = when (providerName) {
      CreateStickerWidget::class.java.name -> WidgetAction.CREATE
      StickerPacksWidget::class.java.name -> WidgetAction.PACKS
      StickerMagnetWidget::class.java.name -> WidgetAction.MAGNET
      else -> null
    }
    isQuickAction = fixedAction != null || providerName == QuickActionWidget::class.java.name
    isShowcase = providerName == StickerShowcaseWidget::class.java.name
    isCatch = providerName == StickerCatchWidget::class.java.name
    isStats = providerName == StickerStatsWidget::class.java.name
    isRecent = providerName == RecentStickersWidget::class.java.name

    val existing = savedInstanceState?.let { BundleCompat.getSerializable(it, DRAFT_KEY, Config::class.java) }
      ?: WidgetPrefs.load(this, widgetId)
    selectedTheme = existing.theme
    selectedAccent = existing.accent
    selectedCorner = existing.corner
    selectedOpacity = existing.opacity
    selectedAction = fixedAction ?: existing.action
    selectedShowcaseMode = existing.showcaseMode
    selectedPackIds.clear()
    selectedPackIds.addAll(existing.packIds)
    selectedSinglePackId = existing.singlePackId
    selectedSingleFileName = existing.singleFileName
    selectedInterval = existing.interval
    selectedTransition = existing.transition
    showHeader = existing.showHeader
    customAccentHex = existing.customAccentHex
    cornerRadiusDp = existing.cornerRadiusDp
    opacityPercent = existing.opacityPercent
    recentViews = existing.recentViews
    statsViews = existing.statsViews
    slideshowEnabled = existing.slideshowEnabled

    WindowCompat.setDecorFitsSystemWindows(window, false)
    setContentView(buildUi())
    refreshUi()

    if (isShowcase) {
      loadShowcaseDataAsync()
    }
  }

  override fun onSaveInstanceState(outState: Bundle) {
    outState.putSerializable(DRAFT_KEY, currentConfig())
    super.onSaveInstanceState(outState)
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
    transition = selectedTransition,
    customAccentHex = customAccentHex,
    cornerRadiusDp = cornerRadiusDp,
    opacityPercent = opacityPercent,
    recentViews = recentViews,
    statsViews = statsViews,
    slideshowEnabled = slideshowEnabled
  )

  private fun buildUi(): LinearLayout {
    val cardColor = getColor(R.color.widget_bg)
    val textSecondary = getColor(R.color.widget_text_secondary)
    val shell = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      setBackgroundColor(getColor(R.color.widget_surface))
      isFocusableInTouchMode = true
    }
    ViewCompat.setOnApplyWindowInsetsListener(shell) { view, windowInsets ->
      val insets = windowInsets.getInsets(
        WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
      )
      val keyboard = windowInsets.getInsets(WindowInsetsCompat.Type.ime())
      view.setPadding(
        insets.left + dp(16),
        insets.top + dp(8),
        insets.right + dp(16),
        maxOf(insets.bottom, keyboard.bottom) + dp(8)
      )
      windowInsets
    }
    val contentWidth = if (resources.configuration.screenWidthDp >=
      620
    ) {
      dp(588)
    } else {
      LinearLayout.LayoutParams.MATCH_PARENT
    }
    val scroll = ScrollView(this).apply { isFillViewport = true }
    val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
    val header = if (resources.configuration.screenHeightDp >= 540) shell else root
    val headerWidth = if (header == shell) contentWidth else LinearLayout.LayoutParams.MATCH_PARENT

    header.addView(
      TextView(this).apply {
        text = getString(R.string.widget_config_title)
        textSize = 22f
        typeface = Typeface.DEFAULT_BOLD
        setTextColor(getColor(R.color.widget_text))
        setPadding(dp(2), dp(2), dp(2), dp(10))
      },
      LinearLayout.LayoutParams(headerWidth, LinearLayout.LayoutParams.WRAP_CONTENT)
    )
    header.addView(
      buildPreviewStage(),
      LinearLayout.LayoutParams(headerWidth, LinearLayout.LayoutParams.WRAP_CONTENT).apply {
        bottomMargin = dp(12)
      }
    )

    if (isQuickAction && fixedAction == null) {
      root.addView(buildActionSection(cardColor, textSecondary))
    }
    if (isRecent) {
      root.addView(
        buildViewSection(cardColor, textSecondary, RecentWidgetView.entries, { it.label }, { recentViews }) {
          recentViews = it
        }
      )
    }
    if (isStats) {
      root.addView(
        buildViewSection(cardColor, textSecondary, StatsWidgetView.entries, { it.label }, { statsViews }) {
          statsViews = it
        }
      )
    }
    if (isShowcase) {
      root.addView(buildShowcaseModeSection(cardColor, textSecondary))
      packSectionCard = buildPackSelectionSection(cardColor, textSecondary).also(root::addView)
      singleSectionCard = buildSingleStickerSection(cardColor, textSecondary).also(root::addView)
      slideshowSectionCard = buildSlideshowSection(cardColor, textSecondary).also(root::addView)
      transitionSectionCard = buildTransitionSection(cardColor, textSecondary).also(root::addView)
      root.addView(buildShowHeaderSection(cardColor, textSecondary))
    }
    if (isShowcase || isRecent || isStats) {
      intervalSectionCard = buildIntervalSection(cardColor, textSecondary).also(root::addView)
    }
    root.addView(buildThemeSection(cardColor, textSecondary))
    root.addView(buildAccentSection(cardColor, textSecondary))
    root.addView(buildSurfaceSection(cardColor, textSecondary))

    saveButton = TextView(this).apply {
      text = "Übernehmen"
      textSize = 16f
      typeface = Typeface.DEFAULT_BOLD
      gravity = Gravity.CENTER
      minimumHeight = dp(48)
      setPadding(dp(8), dp(10), dp(8), dp(10))
      setOnClickListener { saveAndFinish() }
    }
    scroll.addView(root)
    shell.addView(scroll, LinearLayout.LayoutParams(contentWidth, 0, 1f))
    shell.addView(
      saveButton,
      LinearLayout.LayoutParams(contentWidth, LinearLayout.LayoutParams.WRAP_CONTENT).apply {
        topMargin = dp(8)
      }
    )
    return shell
  }

  private fun buildPreviewStage(): FrameLayout {
    val stage = FrameLayout(this).apply {
      background = pillDrawable(getColor(R.color.widget_bg), dp(22).toFloat())
      setPadding(dp(8), dp(8), dp(8), dp(8))
    }

    val cardFrame = FrameLayout(this).apply {
      layoutParams = FrameLayout.LayoutParams(dp(PREVIEW_WIDTH), dp(PREVIEW_HEIGHT), Gravity.CENTER)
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
        layoutParams = LinearLayout.LayoutParams(dp(48), dp(48)).apply {
          if (index < entries.lastIndex) rightMargin = dp(10)
        }
        setOnClickListener {
          selectedAccent = accent
          customAccentHex = null
          colorEditor.setColor(accent.colorHex)
          refreshUi()
        }
      }
      accentButtons[accent] = swatch
      row.addView(swatch)
    }
    scroller.addView(row)
    card.addView(scroller)
    colorEditor = WidgetColorEditor(this, currentConfig().accentHex) {
      customAccentHex = it
      refreshUi()
    }.apply { visibility = if (customAccentHex != null) View.VISIBLE else View.GONE }
    customColorButton = fullChoiceButton("Eigene Farbe", hasBottomGap = true) {
      colorEditor.visibility = if (colorEditor.visibility == View.VISIBLE) View.GONE else View.VISIBLE
      refreshSelectionStyles()
    }
    card.addView(customColorButton)
    card.addView(colorEditor)
    return card
  }

  private fun buildSurfaceSection(cardColor: Int, labelColor: Int): LinearLayout {
    val card = sectionCard(cardColor, "Hintergrund", labelColor)
    val config = currentConfig()
    card.addView(
      WidgetSliderRow(this, "Rundung", MAX_WIDGET_RADIUS_DP, config.resolvedCornerDp.roundToInt(), {
        "$it"
      }) {
        cornerRadiusDp = it
        schedulePreview()
      }
    )
    card.addView(
      WidgetSliderRow(this, "Deckkraft", 100, (config.resolvedOpacity * 100).roundToInt(), { "$it %" }) {
        opacityPercent = it
        schedulePreview()
      }
    )
    return card
  }

  private fun <T> buildViewSection(
    cardColor: Int,
    labelColor: Int,
    entries: List<T>,
    label: (T) -> String,
    selection: () -> Set<T>,
    onChange: (Set<T>) -> Unit
  ): LinearLayout {
    val card = sectionCard(cardColor, "Ansichten", labelColor)
    val modeRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
    val fixed = compactPillButton("Feste Ansicht", hasRightGap = true) {
      onChange(setOf(selection().first()))
      refreshUi()
    }
    val rotating = compactPillButton("Wechselnd", hasRightGap = false) {
      if (selection().size == 1) {
        val first = selection().first()
        onChange(setOf(first, entries.first { it != first }))
        refreshUi()
      }
    }
    viewChoiceButtons.add(fixed to { selection().size == 1 })
    viewChoiceButtons.add(rotating to { selection().size > 1 })
    modeRow.addView(fixed)
    modeRow.addView(rotating)
    card.addView(modeRow)
    card.addView(emptyHintView("Wähle eine feste Ansicht oder mindestens zwei zum Wechseln."))
    for (entry in entries) {
      val button = fullChoiceButton(label(entry), entry != entries.last()) {
        val current = selection()
        when {
          current.size == 1 -> onChange(setOf(entry))
          entry !in current -> onChange(current + entry)
          current.size > 2 -> onChange(current - entry)
        }
        refreshUi()
      }
      viewChoiceButtons.add(button to { entry in selection() })
      card.addView(button)
    }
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
    val card = sectionCard(cardColor, "Wechselintervall", labelColor)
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

  private fun buildSlideshowSection(cardColor: Int, labelColor: Int): LinearLayout {
    val card = sectionCard(cardColor, "Wiedergabe", labelColor)
    val fixed = fullChoiceButton("Ersten Sticker anzeigen", hasBottomGap = true) {
      slideshowEnabled = false
      refreshUi()
    }
    val automatic = fullChoiceButton("Sticker automatisch wechseln", hasBottomGap = false) {
      slideshowEnabled = true
      refreshUi()
    }
    slideshowButtons[false] = fixed
    slideshowButtons[true] = automatic
    card.addView(fixed)
    card.addView(automatic)
    return card
  }

  private fun buildTransitionSection(cardColor: Int, labelColor: Int): LinearLayout {
    val card = sectionCard(cardColor, "Wechselanimation", labelColor)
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
      maxLines = 2
      ellipsize = TextUtils.TruncateAt.END
      setPadding(dp(6), dp(10), dp(6), dp(10))
      minimumHeight = dp(48)
      layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply {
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
      maxLines = 2
      ellipsize = TextUtils.TruncateAt.END
      setPadding(dp(14), dp(10), dp(14), dp(10))
      minimumHeight = dp(48)
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT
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
    schedulePreview()
  }

  private fun schedulePreview() {
    if (previewScheduled) return
    previewScheduled = true
    previewBgView.postOnAnimation {
      previewScheduled = false
      if (!isDestroyed) refreshLivePreview()
    }
  }

  private fun refreshSelectionStyles() {
    val dark = isDark()
    val idleBg = getColor(R.color.widget_surface)
    val idleText = getColor(R.color.widget_text)
    val accentColor = Color.parseColor(currentConfig().accentHex)
    val activeText = contrastText(accentColor)
    val activeOutline = getColor(R.color.widget_text_secondary)
    val pillRadius = dp(12).toFloat()

    fun applyPill(btn: TextView, active: Boolean) {
      btn.isSelected = active
      btn.background = pillDrawable(
        color = if (active) accentColor else idleBg,
        radiusPx = pillRadius,
        strokeWidthPx = if (active) dp(1) else 0,
        strokeColor = activeOutline
      )
      btn.setTextColor(if (active) activeText else idleText)
    }

    for ((theme, btn) in themeButtons) applyPill(btn, theme == selectedTheme)
    for ((action, btn) in actionButtons) applyPill(btn, action == selectedAction)
    for ((mode, btn) in showcaseModeButtons) applyPill(btn, mode == selectedShowcaseMode)
    for ((interval, btn) in intervalButtons) applyPill(btn, interval == selectedInterval)
    for ((transition, btn) in transitionButtons) applyPill(btn, transition == selectedTransition)
    for ((flag, btn) in slideshowButtons) applyPill(btn, flag == slideshowEnabled)
    for ((btn, active) in viewChoiceButtons) applyPill(btn, active())
    for ((flag, btn) in headerButtons) applyPill(btn, flag == showHeader)
    for ((packId, btn) in packChipButtons) applyPill(btn, packId in selectedPackIds)
    customColorButton.text = customAccentHex?.let { "Eigene Farbe · $it" } ?: "Eigene Farbe"
    applyPill(customColorButton, colorEditor.visibility == View.VISIBLE)

    val ringColor = getColor(R.color.widget_text)
    for ((accent, swatch) in accentButtons) {
      val active = customAccentHex == null && accent == selectedAccent
      val swatchFill = Color.parseColor(accent.colorHex)
      swatch.isSelected = active
      swatch.background = GradientDrawable().apply {
        cornerRadius = dp(12).toFloat()
        setColor(swatchFill)
        if (active) {
          setStroke(dp(3), ringColor)
        } else if (dark && accent == WidgetAccent.GRAPHITE) {
          setStroke(dp(1), activeOutline)
        }
      }
      swatch.text = if (active) "✓" else ""
      swatch.setTextColor(contrastText(swatchFill))
    }

    val tileIdleBg = getColor(R.color.widget_surface)
    val tileRadius = dp(14).toFloat()
    val selectedBorderColor = getColor(R.color.colorPrimary)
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
      color = accentColor,
      radiusPx = dp(16).toFloat(),
      strokeWidthPx = dp(1),
      strokeColor = activeOutline
    )
    saveButton.setTextColor(activeText)
  }

  private fun contrastText(color: Int): Int = if (Color.luminance(color) > 0.179f) Color.BLACK else Color.WHITE

  private fun refreshShowcaseVisibility() {
    packSectionCard?.visibility =
      if (selectedShowcaseMode == ShowcaseMode.PACKS) View.VISIBLE else View.GONE
    singleSectionCard?.visibility =
      if (selectedShowcaseMode == ShowcaseMode.SINGLE) View.VISIBLE else View.GONE
    val canPlay = isShowcase && selectedShowcaseMode != ShowcaseMode.SINGLE
    slideshowSectionCard?.visibility = if (canPlay) View.VISIBLE else View.GONE
    val plays = canPlay && slideshowEnabled
    val usesInterval = plays || recentViews.size > 1 || RecentWidgetView.SLIDESHOW in recentViews || statsViews.size > 1
    intervalSectionCard?.visibility = if (usesInterval) View.VISIBLE else View.GONE
    transitionSectionCard?.visibility = if (plays) View.VISIBLE else View.GONE
  }

  private fun refreshLivePreview() {
    val cfg = currentConfig()
    val dark = isDark()
    val defaultAccent = defaultAccentSurface()

    val cardBitmap = WidgetBackground.renderCard(
      widthPx = dp(PREVIEW_WIDTH),
      heightPx = dp(PREVIEW_HEIGHT),
      density = resources.displayMetrics.density,
      config = cfg,
      isNight = dark,
      defaultAccentSurface = defaultAccent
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

      previewIconView.visibility = View.GONE
      previewStickerView.visibility = View.VISIBLE
      if (selectedThumb == null) {
        previewStickerView.setImageResource(R.drawable.widget_preview_sticker)
      } else {
        previewStickerView.setImageBitmap(selectedThumb)
      }
      val size = dp(if (showHeader) 62 else 96)
      previewStickerView.layoutParams = LinearLayout.LayoutParams(size, size).apply {
        bottomMargin = if (showHeader) dp(4) else 0
      }

      previewTextBox.visibility = if (showHeader) View.VISIBLE else View.GONE
      previewTitleView.text = when (selectedShowcaseMode) {
        ShowcaseMode.ALL -> "Alle Sticker"
        ShowcaseMode.PACKS -> "Ausgewählte Packs"
        ShowcaseMode.SINGLE -> "Einzelner Sticker"
      }
      previewSubtitleView.text = when {
        selectedThumb == null -> "Beispiel"
        selectedShowcaseMode == ShowcaseMode.SINGLE || !slideshowEnabled -> "Feste Ansicht"
        else -> "Wechselt alle ${selectedInterval.label}"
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
        val view = StatsWidgetView.entries.first { it in statsViews }
        showPreviewArt(R.drawable.widget_preview_stats_chart, 94, 40)
        previewTitleView.text = if (view == StatsWidgetView.OVERVIEW) "48 Sticker" else view.label
        previewSubtitleView.text = "Beispieldaten"
      }
      else -> {
        val view = RecentWidgetView.entries.first { it in recentViews }
        val grid = view == RecentWidgetView.GRID
        val art = if (grid) R.drawable.widget_preview_recent_art else R.drawable.widget_preview_sticker
        showPreviewArt(art, if (grid) 170 else 52, 52)
        previewTitleView.text = "Zuletzt gemacht"
        previewSubtitleView.text = view.label
      }
    }
  }

  private fun showPreviewArt(drawable: Int, width: Int, height: Int) {
    previewIconView.visibility = View.GONE
    previewStickerView.visibility = View.VISIBLE
    previewStickerView.setImageResource(drawable)
    previewStickerView.layoutParams = LinearLayout.LayoutParams(dp(width), dp(height)).apply { bottomMargin = dp(4) }
  }

  private fun saveAndFinish() {
    if (colorEditor.visibility == View.VISIBLE && !colorEditor.validate()) return
    WidgetPrefs.save(this, widgetId, currentConfig())
    StickerWidgets.updateAll(this)
    val result = Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId)
    setResult(RESULT_OK, result)
    finish()
  }
}
