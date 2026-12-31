/** Lets users enter a named or hexadecimal widget color, or mix one with three sliders. */
package com.frieb.wasticker.widgets

import android.content.Context
import android.graphics.Color
import android.text.InputType
import android.widget.EditText
import android.widget.LinearLayout
import androidx.core.widget.doAfterTextChanged
import com.frieb.wasticker.R
import java.util.Locale
import kotlin.math.roundToInt

internal class WidgetColorEditor(
  context: Context,
  initialHex: String,
  private val onChange: (String) -> Unit
) : LinearLayout(context) {
  private val channels = FloatArray(3)
  private val input = EditText(context).apply {
    hint = "Hex-Code oder Farbname"
    inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
    maxLines = 1
    setTextColor(context.getColor(R.color.widget_text))
    setHintTextColor(context.getColor(R.color.widget_text_secondary))
  }
  private val hue: WidgetSliderRow
  private val saturation: WidgetSliderRow
  private val brightness: WidgetSliderRow
  private var settingInput = false

  init {
    orientation = VERTICAL
    Color.colorToHSV(Color.parseColor(initialHex), channels)
    input.setText(initialHex)
    addView(input, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT))
    hue = WidgetSliderRow(context, "Farbton", 359, channels[0].toInt(), { "$it°" }) {
      channels[0] = it.toFloat()
      mixColor()
    }
    saturation = percentSlider("Sättigung", 1)
    brightness = percentSlider("Helligkeit", 2)
    addView(hue)
    addView(saturation)
    addView(brightness)
    input.doAfterTextChanged { text ->
      if (!settingInput) {
        parseColor(text.toString())?.let {
          input.error = null
          setChannels(it)
          onChange(it)
        }
      }
    }
  }

  fun setColor(hex: String) {
    setChannels(hex)
    setInput(hex)
  }

  fun setTint(color: Int) = listOf(hue, saturation, brightness).forEach { it.setTint(color) }

  fun validate(): Boolean {
    if (parseColor(input.text.toString()) != null) return true
    input.error = "Gib sechs Hex-Zeichen ein, zum Beispiel #FF6117."
    input.requestFocus()
    return false
  }

  private fun percentSlider(label: String, index: Int) =
    WidgetSliderRow(context, label, 100, (channels[index] * 100).roundToInt(), { "$it %" }) {
      channels[index] = it / 100f
      mixColor()
    }

  private fun setChannels(hex: String) {
    Color.colorToHSV(Color.parseColor(hex), channels)
    hue.setValue(channels[0].roundToInt().coerceAtMost(359))
    saturation.setValue((channels[1] * 100).roundToInt())
    brightness.setValue((channels[2] * 100).roundToInt())
  }

  private fun mixColor() {
    val color = Color.HSVToColor(channels) and 0xffffff
    val hex = String.format(Locale.ROOT, "#%06X", color)
    setInput(hex)
    onChange(hex)
  }

  private fun setInput(hex: String) {
    settingInput = true
    input.setText(hex)
    input.error = null
    settingInput = false
  }

  private fun parseColor(raw: String): String? {
    val name = raw.trim()
    return normalizeWidgetColor(name) ?: WidgetAccent.fixed.firstOrNull {
      it.label.equals(name, ignoreCase = true) || it.id.equals(name, ignoreCase = true)
    }?.colorHex
  }
}
