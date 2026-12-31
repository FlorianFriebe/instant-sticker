/** Builds an accessible native slider with a live value for the widget settings. */
package com.frieb.wasticker.widgets

import android.content.Context
import android.content.res.ColorStateList
import android.view.Gravity
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView
import com.frieb.wasticker.R
import kotlin.math.roundToInt

internal class WidgetSliderRow(
  context: Context,
  label: String,
  maximum: Int,
  initial: Int,
  private val format: (Int) -> String,
  onChange: (Int) -> Unit
) : LinearLayout(context) {
  private val value: TextView
  private val slider: SeekBar

  init {
    orientation = VERTICAL
    val header = LinearLayout(context).apply {
      gravity = Gravity.CENTER_VERTICAL
      addView(
        makeText(label),
        LayoutParams(0, LayoutParams.WRAP_CONTENT, 1f)
      )
    }
    value = makeText(format(initial))
    header.addView(value)
    addView(header)
    slider = SeekBar(context).apply {
      max = maximum
      progress = initial
      contentDescription = label
      minimumHeight = (48 * resources.displayMetrics.density).roundToInt()
      setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
        override fun onProgressChanged(view: SeekBar, progress: Int, fromUser: Boolean) {
          value.text = format(progress)
          if (fromUser) onChange(progress)
        }

        override fun onStartTrackingTouch(view: SeekBar) = Unit

        override fun onStopTrackingTouch(view: SeekBar) = Unit
      })
    }
    addView(slider, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT))
    setTint(context.getColor(R.color.colorPrimary))
  }

  fun setValue(progress: Int) {
    slider.progress = progress
  }

  fun setTint(color: Int) {
    val tint = ColorStateList.valueOf(color)
    slider.progressTintList = tint
    slider.thumbTintList = tint
  }

  private fun makeText(label: String) = TextView(context).apply {
    text = label
    textSize = 14f
    setTextColor(context.getColor(R.color.widget_text))
  }
}
