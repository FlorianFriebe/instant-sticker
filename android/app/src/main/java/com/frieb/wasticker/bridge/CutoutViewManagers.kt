/** React Native ViewManagers of the native drawings in "Freistellen": glow, live strokes, dots and outline. */
package com.frieb.wasticker.bridge

import android.graphics.Color
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp
import com.frieb.wasticker.motion.CutoutOutlineView
import com.frieb.wasticker.motion.CutoutStageView
import com.frieb.wasticker.motion.StageStroke

class CutoutStageViewManager : SimpleViewManager<CutoutStageView>() {
  override fun getName(): String = "CutoutStageView"

  override fun createViewInstance(reactContext: ThemedReactContext) = CutoutStageView(reactContext)

  @ReactProp(name = "picture")
  fun setPicture(view: CutoutStageView, uri: String?) = view.setPicture(uri)

  /** Left, top, width, height of the picture in dp. */
  @ReactProp(name = "area")
  fun setArea(view: CutoutStageView, area: ReadableArray?) {
    val v = area.floats()
    if (v.size == 4) view.setArea(v[0], v[1], v[2], v[3])
  }

  /** Accent (stays), dimming of the background and colour of what goes, "#AARRGGBB". */
  @ReactProp(name = "stageColors")
  fun setStageColors(view: CutoutStageView, colors: ReadableArray?) {
    if (colors?.size() != 3) return
    view.setColors(
      Color.parseColor(colors.getString(0)),
      Color.parseColor(colors.getString(1)),
      Color.parseColor(colors.getString(2))
    )
  }

  /** Outer lines of the subjects to tap (x,y pairs, 0..1); empty = no glow. */
  @ReactProp(name = "glow")
  fun setGlow(view: CutoutStageView, contours: ReadableArray?) =
    view.setGlow((0 until (contours?.size() ?: 0)).map { contours!!.getArray(it).floats() })

  /** Strokes not yet in the cut-out picture: {erase, radius, points, mode, live}. */
  @ReactProp(name = "strokes")
  fun setStrokes(view: CutoutStageView, strokes: ReadableArray?) = view.setStrokes(strokes.strokes())

  /** [number of the run, centre x, centre y]; a new number starts "Punkte". */
  @ReactProp(name = "dots")
  fun setDots(view: CutoutStageView, dots: ReadableArray?) {
    val v = dots.floats()
    if (v.size == 3) view.startDots(v[0].toInt(), v[1], v[2])
  }

  @ReactProp(name = "still")
  fun setStill(view: CutoutStageView, still: Boolean) {
    view.still = still
  }
}

class CutoutOutlineViewManager : SimpleViewManager<CutoutOutlineView>() {
  override fun getName(): String = "CutoutOutlineView"

  override fun createViewInstance(reactContext: ThemedReactContext) = CutoutOutlineView(reactContext)

  @ReactProp(name = "uri")
  fun setUri(view: CutoutOutlineView, uri: String?) = view.setUri(uri)

  /** Left, top, width, height of the picture and the outline's thickness, all in dp. */
  @ReactProp(name = "area")
  fun setArea(view: CutoutOutlineView, area: ReadableArray?) {
    val v = area.floats()
    if (v.size == 5) view.setArea(v[0], v[1], v[2], v[3], v[4])
  }

  /** Strokes not yet in the picture: the outline already follows them. */
  @ReactProp(name = "strokes")
  fun setStrokes(view: CutoutOutlineView, strokes: ReadableArray?) = view.setStrokes(strokes.strokes())

  @ReactProp(name = "above")
  fun setAbove(view: CutoutOutlineView, above: Boolean) {
    view.above = above
  }

  /** "#RRGGBB", then "clip" when the outline stops at the picture's edge. */
  @ReactProp(name = "look")
  fun setLook(view: CutoutOutlineView, look: ReadableArray?) {
    if (look?.size() != 2) return
    view.setLook(Color.parseColor(look.getString(0)), look.getString(1) == "clip")
  }
}

private fun ReadableArray?.floats(): FloatArray =
  if (this == null) FloatArray(0) else FloatArray(size()) { getDouble(it).toFloat() }

private fun ReadableArray?.strokes(): List<StageStroke> = (0 until (this?.size() ?: 0)).mapNotNull { i ->
  val m = this?.getMap(i) ?: return@mapNotNull null
  val mode = m.optString("mode")
  StageStroke(
    erase = m.getBoolean("erase"),
    radius = m.getDouble("radius").toFloat(),
    points = m.getArray("points").floats(),
    ring = mode == "area" || mode == "subject",
    guess = mode == "subject",
    live = m.hasKey("live") && m.getBoolean("live")
  )
}
