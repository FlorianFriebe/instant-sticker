/** React Native ViewManager of the bottom nav's drop; its children are the dark labels. */
package com.frieb.wasticker.bridge

import android.graphics.Color
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewGroupManager
import com.facebook.react.uimanager.annotations.ReactProp
import com.frieb.wasticker.motion.NavDropView

class NavDropViewManager : ViewGroupManager<NavDropView>() {
  override fun getName(): String = "NavDropView"

  override fun createViewInstance(reactContext: ThemedReactContext): NavDropView = NavDropView(reactContext)

  /** [left x, left width, right x, right width, row width, tab height] in dp. */
  @ReactProp(name = "tabs")
  fun setTabs(view: NavDropView, tabs: ReadableArray?) =
    view.setTabs(FloatArray(tabs?.size() ?: 0) { tabs!!.getDouble(it).toFloat() })

  @ReactProp(name = "fill", customType = "Color")
  fun setFill(view: NavDropView, color: Int?) = view.setFill(color ?: Color.TRANSPARENT)

  @ReactProp(name = "still")
  fun setStill(view: NavDropView, still: Boolean) {
    view.still = still
  }
}
