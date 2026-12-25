/** React Native ViewManager of the dot matrix behind the sticker while it is being made. */
package com.frieb.wasticker.bridge

import android.graphics.Color
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp
import com.frieb.wasticker.motion.DotWaveView

class DotWaveViewManager : SimpleViewManager<DotWaveView>() {
  override fun getName(): String = "DotWaveView"

  override fun createViewInstance(reactContext: ThemedReactContext): DotWaveView = DotWaveView(reactContext)

  /** 0..1, how far the sticker is. */
  @ReactProp(name = "level")
  fun setLevel(view: DotWaveView, level: Float) = view.setLevel(level)

  @ReactProp(name = "clearing")
  fun setClearing(view: DotWaveView, clearing: Boolean) = view.setClearing(clearing)

  @ReactProp(name = "still")
  fun setStill(view: DotWaveView, still: Boolean) {
    view.still = still
  }

  /** [sticker centre x, centre y, side, header bottom, card top] in dp. */
  @ReactProp(name = "area")
  fun setArea(view: DotWaveView, area: ReadableArray?) =
    view.setLayout(FloatArray(area?.size() ?: 0) { area!!.getDouble(it).toFloat() })

  /** [filled, rest] as "#RRGGBB". */
  @ReactProp(name = "dotColors")
  fun setDotColors(view: DotWaveView, colors: ReadableArray?) {
    if (colors?.size() != 2) return
    view.setColors(Color.parseColor(colors.getString(0)), Color.parseColor(colors.getString(1)))
  }
}
