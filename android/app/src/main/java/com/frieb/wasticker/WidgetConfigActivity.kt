package com.frieb.wasticker

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.view.Gravity
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import com.frieb.wasticker.widgets.Config
import com.frieb.wasticker.widgets.WidgetAction
import com.frieb.wasticker.widgets.WidgetPrefs
import com.frieb.wasticker.widgets.WidgetTheme

/**
 * Reconfigurable setup screen for all Instant-Sticker homescreen widgets (style theme + action
 * choice for QuickActionWidget). Built with lightweight native views so it opens instantaneously.
 */
class WidgetConfigActivity : Activity() {
  private var widgetId = AppWidgetManager.INVALID_APPWIDGET_ID
  private var selectedTheme = WidgetTheme.SYSTEM
  private var selectedAction = WidgetAction.CREATE
  private var showActionPicker = false

  private val themeButtons = mutableMapOf<WidgetTheme, TextView>()
  private val actionButtons = mutableMapOf<WidgetAction, TextView>()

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
    selectedAction = existing.action

    val info = AppWidgetManager.getInstance(this).getAppWidgetInfo(widgetId)
    showActionPicker = info?.provider?.className == QuickActionWidget::class.java.name

    setContentView(buildUi())
    refreshSelectionStyles()
  }

  private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

  private fun isDark(): Boolean =
    (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
      Configuration.UI_MODE_NIGHT_YES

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
      setPadding(dp(20), dp(48), dp(20), dp(32))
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
        text = "Design und Größe lassen sich jederzeit am Homescreen ändern."
        textSize = 14f
        setTextColor(textSecondary)
        setPadding(0, dp(4), 0, dp(20))
      }
    )

    // Theme section card
    val themeCard = sectionCard(cardColor, "Design-Stil", textSecondary)
    val themeRow = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
    for (theme in WidgetTheme.entries) {
      val btn = choiceButton(theme.label) {
        selectedTheme = theme
        refreshSelectionStyles()
      }
      themeButtons[theme] = btn
      themeRow.addView(btn)
    }
    themeCard.addView(themeRow)
    root.addView(themeCard)

    // Action section card (for QuickActionWidget)
    if (showActionPicker) {
      val actionCard = sectionCard(cardColor, "Button-Aktion", textSecondary)
      val actionRow = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
      for (action in WidgetAction.entries) {
        val btn = choiceButton(action.label) {
          selectedAction = action
          refreshSelectionStyles()
        }
        actionButtons[action] = btn
        actionRow.addView(btn)
      }
      actionCard.addView(actionRow)
      root.addView(actionCard)
    }

    // Primary save button
    val save = TextView(this).apply {
      text = "Übernehmen"
      textSize = 16f
      typeface = Typeface.DEFAULT_BOLD
      setTextColor(Color.WHITE)
      gravity = Gravity.CENTER
      background = pillDrawable(Color.parseColor("#FF6117"), 999f)
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        dp(52)
      ).apply { topMargin = dp(24) }
      setOnClickListener { saveAndFinish() }
    }
    root.addView(save)
    scroll.addView(root)
    return scroll
  }

  private fun sectionCard(cardColor: Int, title: String, labelColor: Int): LinearLayout {
    val card = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dp(16), dp(14), dp(16), dp(14))
      background = pillDrawable(cardColor, dp(24).toFloat())
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT
      ).apply { bottomMargin = dp(14) }
    }
    card.addView(
      TextView(this).apply {
        text = title.uppercase()
        textSize = 12f
        typeface = Typeface.DEFAULT_BOLD
        setTextColor(labelColor)
        setPadding(dp(4), 0, 0, dp(10))
      }
    )
    return card
  }

  private fun choiceButton(label: String, onClick: () -> Unit): TextView =
    TextView(this).apply {
      text = label
      textSize = 15f
      typeface = Typeface.DEFAULT_BOLD
      gravity = Gravity.CENTER_VERTICAL
      setPadding(dp(16), dp(12), dp(16), dp(12))
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        dp(48)
      ).apply { bottomMargin = dp(6) }
      setOnClickListener { onClick() }
    }

  private fun pillDrawable(color: Int, radiusPx: Float): GradientDrawable =
    GradientDrawable().apply {
      setColor(color)
      cornerRadius = radiusPx
    }

  private fun refreshSelectionStyles() {
    val dark = isDark()
    val idleBg = Color.parseColor(if (dark) "#2E2E2E" else "#F2F2F2")
    val idleText = Color.parseColor(if (dark) "#F2F2F2" else "#252525")
    val activeBg = Color.parseColor("#FF6117")
    val radius = dp(12).toFloat()

    for ((theme, btn) in themeButtons) {
      val on = theme == selectedTheme
      btn.background = pillDrawable(if (on) activeBg else idleBg, radius)
      btn.setTextColor(if (on) Color.WHITE else idleText)
    }
    for ((action, btn) in actionButtons) {
      val on = action == selectedAction
      btn.background = pillDrawable(if (on) activeBg else idleBg, radius)
      btn.setTextColor(if (on) Color.WHITE else idleText)
    }
  }

  private fun saveAndFinish() {
    WidgetPrefs.save(this, widgetId, Config(theme = selectedTheme, action = selectedAction))
    StickerWidgets.updateAll(this)
    val result = Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId)
    setResult(RESULT_OK, result)
    finish()
  }
}
