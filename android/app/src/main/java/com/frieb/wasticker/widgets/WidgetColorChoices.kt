/** "Farbe" in the widget settings: follow the app, one of ten colors, or an own one; for this widget only. */
package com.frieb.wasticker.widgets

import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.widget.LinearLayout
import android.widget.TextView
import com.frieb.wasticker.R

/** What is chosen: a color of the list, or an own one that wins over it. */
internal data class WidgetColorChoice(val accent: WidgetAccent, val customHex: String?)

internal class WidgetColorChoices(
  context: Context,
  private val initial: Config,
  private val onChange: (WidgetColorChoice) -> Unit
) : LinearLayout(context) {
  private var choice = WidgetColorChoice(initial.accent, initial.customAccentHex)
  private val swatches = mutableMapOf<WidgetAccent, TextView>()
  private val followApp = choiceButton { choose(WidgetAccent.APP) }
  private val ownColor = choiceButton { toggleEditor() }
  private val editor = WidgetColorEditor(context, initial.accentHex) { hex ->
    choice = choice.copy(customHex = hex)
    onChange(choice)
  }

  init {
    orientation = VERTICAL
    addView(followApp, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT))
    for (rowColors in WidgetAccent.fixed.chunked(COLUMNS)) {
      val row = LinearLayout(context).apply { orientation = HORIZONTAL }
      for (accent in rowColors) row.addView(swatch(accent))
      addView(row, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT).apply { topMargin = dp(8) })
    }
    addView(ownColor)
    editor.visibility = if (choice.customHex == null) GONE else VISIBLE
    addView(editor)
  }

  /** False (with a hint on the field) while the open color field holds no valid color. */
  fun validate(): Boolean = editor.visibility != VISIBLE || editor.validate()

  /** Marks the choice; [stylePill] is the page's look for chosen and idle buttons. */
  fun refresh(sliderColor: Int, stylePill: (TextView, Boolean) -> Unit) {
    editor.setTint(sliderColor)
    val follows = choice.customHex == null && choice.accent == WidgetAccent.APP
    followApp.text = "Wie die App · ${WidgetAccent.ofApp(initial.appColorWay).label}"
    stylePill(followApp, follows)
    ownColor.text = choice.customHex?.let { "Eigene Farbe · $it" } ?: "Eigene Farbe"
    stylePill(ownColor, choice.customHex != null)
    val ring = context.getColor(R.color.widget_text)
    val outline = context.getColor(R.color.widget_text_secondary)
    for ((accent, view) in swatches) {
      val active = choice.customHex == null && accent == choice.accent
      val fill = Color.parseColor(accent.colorHex)
      view.isSelected = active
      view.background = GradientDrawable().apply {
        cornerRadius = dp(12).toFloat()
        setColor(fill)
        setStroke(dp(if (active) 3 else 1), if (active) ring else outline)
      }
      view.text = if (active) "✓" else ""
      view.setTextColor(WidgetBackground.onAccent(fill))
    }
  }

  private fun choose(accent: WidgetAccent) {
    choice = WidgetColorChoice(accent, null)
    editor.visibility = GONE
    editor.setColor(initial.copy(accent = accent, customAccentHex = null).accentHex)
    onChange(choice)
  }

  private fun toggleEditor() {
    editor.visibility = if (editor.visibility == VISIBLE) GONE else VISIBLE
  }

  private fun swatch(accent: WidgetAccent): TextView = TextView(context).apply {
    textSize = 16f
    typeface = Typeface.DEFAULT_BOLD
    gravity = Gravity.CENTER
    contentDescription = accent.label
    layoutParams = LayoutParams(dp(48), dp(48)).apply { marginEnd = dp(8) }
    setOnClickListener { choose(accent) }
    swatches[accent] = this
  }

  private fun choiceButton(onClick: () -> Unit): TextView = TextView(context).apply {
    textSize = 14f
    typeface = Typeface.DEFAULT_BOLD
    gravity = Gravity.CENTER_VERTICAL
    maxLines = 2
    setPadding(dp(14), dp(10), dp(14), dp(10))
    minimumHeight = dp(48)
    layoutParams = LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT).apply { topMargin = dp(8) }
    setOnClickListener { onClick() }
  }

  private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

  private companion object {
    const val COLUMNS = 5
  }
}
