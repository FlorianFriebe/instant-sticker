/** React Native ViewManager exposing the native Android RecyclerView gallery grid to CreateTab. */
package com.frieb.wasticker.bridge

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.annotations.ReactProp
import com.facebook.react.uimanager.events.Event
import com.frieb.wasticker.gallery.GalleryGridListener
import com.frieb.wasticker.gallery.GalleryGridView
import com.frieb.wasticker.gallery.GalleryItem
import com.frieb.wasticker.gallery.GalleryThemePalette
import com.frieb.wasticker.gallery.GalleryTileOrigin

/** Bridges [GalleryGridView] props and Fabric-compatible direct events with React Native. */
class NativeGalleryGridViewManager : SimpleViewManager<GalleryGridView>() {
  override fun getName(): String = REACT_CLASS

  override fun createViewInstance(reactContext: ThemedReactContext): GalleryGridView =
    GalleryGridView(reactContext)

  override fun addEventEmitters(
    reactContext: ThemedReactContext,
    view: GalleryGridView,
  ) {
    view.listener =
      object : GalleryGridListener {
        override fun onSelectMedia(
          item: GalleryItem,
          origin: GalleryTileOrigin?,
        ) {
          val payload = itemToMap(item)
          if (origin != null) {
            payload.putMap(
              "origin",
              Arguments.createMap().apply {
                putDouble("x", origin.x.toDouble())
                putDouble("y", origin.y.toDouble())
                putDouble("width", origin.width.toDouble())
                putDouble("height", origin.height.toDouble())
              },
            )
          }
          dispatch(reactContext, view, "topSelectMedia", payload)
        }

        override fun onSelectionChange(items: List<GalleryItem>) {
          val arr = Arguments.createArray()
          for (it in items) arr.pushMap(itemToMap(it))
          val payload = Arguments.createMap().apply { putArray("items", arr) }
          dispatch(reactContext, view, "topSelectionChange", payload)
        }

        override fun onColumnsChange(columns: Int) {
          val payload = Arguments.createMap().apply { putInt("columns", columns) }
          dispatch(reactContext, view, "topColumnsChange", payload)
        }

        override fun onStateChange(
          loading: Boolean,
          count: Int,
        ) {
          val payload =
            Arguments.createMap().apply {
              putBoolean("loading", loading)
              putInt("count", count)
            }
          dispatch(reactContext, view, "topGalleryState", payload)
        }

        override fun onRefreshRequested() {
          dispatch(reactContext, view, "topGalleryRefresh", Arguments.createMap())
        }
      }
  }

  override fun getExportedCustomDirectEventTypeConstants(): MutableMap<String, Any> {
    val map = super.getExportedCustomDirectEventTypeConstants() ?: HashMap()
    map["topSelectMedia"] = mapOf("registrationName" to "onSelectMedia")
    map["topSelectionChange"] = mapOf("registrationName" to "onSelectionChange")
    map["topColumnsChange"] = mapOf("registrationName" to "onColumnsChange")
    map["topGalleryState"] = mapOf("registrationName" to "onGalleryState")
    map["topGalleryRefresh"] = mapOf("registrationName" to "onGalleryRefresh")
    return map
  }

  @ReactProp(name = "permissionGranted")
  fun setPermissionGranted(
    view: GalleryGridView,
    granted: Boolean,
  ) {
    view.setPermissionGranted(granted)
  }

  @ReactProp(name = "query")
  fun setQuery(
    view: GalleryGridView,
    raw: ReadableMap?,
  ) {
    if (raw == null) return
    val filter = if (raw.hasKey("filter")) raw.getString("filter") ?: "all" else "all"
    val sortAsc = raw.hasKey("sortAsc") && raw.getBoolean("sortAsc")
    val fromSec = if (raw.hasKey("fromSec")) raw.getDouble("fromSec").toLong() else 0L
    val toSec = if (raw.hasKey("toSec")) raw.getDouble("toSec").toLong() else 0L
    val fileNameQuery =
      if (raw.hasKey("fileNameQuery")) raw.getString("fileNameQuery").orEmpty().trim().take(128) else ""
    view.setQueryProps(filter, sortAsc, fromSec, toSec, fileNameQuery)
  }

  @ReactProp(name = "gridSpec")
  fun setGridSpec(
    view: GalleryGridView,
    raw: ReadableMap?,
  ) {
    if (raw == null) return
    val cols = if (raw.hasKey("columns")) raw.getInt("columns") else 3
    val min = if (raw.hasKey("min")) raw.getInt("min") else 2
    val max = if (raw.hasKey("max")) raw.getInt("max") else 6
    view.setColumnRange(cols, min, max)
  }

  @ReactProp(name = "selectedIds")
  fun setSelectedIds(
    view: GalleryGridView,
    raw: ReadableArray?,
  ) {
    val ids =
      if (raw == null) {
        emptyList()
      } else {
        (0 until raw.size()).mapNotNull { raw.getString(it) }
      }
    view.setSelectedIds(ids)
  }

  @ReactProp(name = "bottomInset")
  fun setBottomInset(
    view: GalleryGridView,
    dpValue: Float,
  ) {
    view.setBottomInsetDp(dpValue)
  }

  /** Height of the filter row lying on the grid (dp). */
  @ReactProp(name = "topInset")
  fun setTopInset(
    view: GalleryGridView,
    dpValue: Float,
  ) {
    view.setTopInsetDp(dpValue)
  }

  /** Part of the grid under the app's header (dp). */
  @ReactProp(name = "coveredTop")
  fun setCoveredTop(
    view: GalleryGridView,
    dpValue: Float,
  ) {
    view.setCoveredTopDp(dpValue)
  }

  /** Height of the filters at the lower end of that row (dp); they stay in view while zooming. */
  @ReactProp(name = "headPinned")
  fun setHeadPinned(
    view: GalleryGridView,
    dpValue: Float,
  ) {
    view.setHeadPinnedDp(dpValue)
  }

  /** nativeID of the filter row that scrolls with the pictures. */
  @ReactProp(name = "headId")
  fun setHeadId(
    view: GalleryGridView,
    id: String?,
  ) {
    view.setHeadId(id)
  }

  @ReactProp(name = "themeColors")
  fun setThemeColors(
    view: GalleryGridView,
    raw: ReadableMap?,
  ) {
    view.setThemePalette(GalleryThemePalette.fromMap(raw))
  }

  @ReactProp(name = "hapticsEnabled", defaultBoolean = true)
  fun setHapticsEnabled(
    view: GalleryGridView,
    enabled: Boolean,
  ) {
    view.setHapticsEnabled(enabled)
  }

  @ReactProp(name = "scrollTopToken")
  fun setScrollTopToken(
    view: GalleryGridView,
    token: Int,
  ) {
    view.setScrollTopToken(token)
  }

  @ReactProp(name = "refreshToken")
  fun setRefreshToken(
    view: GalleryGridView,
    token: Int,
  ) {
    view.setRefreshToken(token)
  }

  private fun dispatch(
    reactContext: ThemedReactContext,
    view: GalleryGridView,
    eventName: String,
    payload: WritableMap,
  ) {
    val dispatcher = UIManagerHelper.getEventDispatcher(reactContext) ?: return
    val surfaceId = UIManagerHelper.getSurfaceId(view)
    dispatcher.dispatchEvent(DirectGalleryEvent(surfaceId, view.id, eventName, payload))
  }

  private fun itemToMap(item: GalleryItem): WritableMap =
    Arguments.createMap().apply {
      putString("id", item.id)
      putString("uri", item.uri)
      putString("kind", item.kind)
      putInt("width", item.width)
      putInt("height", item.height)
      putDouble("durationMs", item.durationMs.toDouble())
      putDouble("dateAddedSec", item.dateAddedSec.toDouble())
      putBoolean("isFavorite", item.isFavorite)
      putString("mimeType", item.mimeType)
      putString("displayName", item.displayName)
    }

  private class DirectGalleryEvent(
    surfaceId: Int,
    viewTag: Int,
    private val name: String,
    private val data: WritableMap,
  ) : Event<DirectGalleryEvent>(surfaceId, viewTag) {
    override fun getEventName(): String = name

    override fun getEventData(): WritableMap = data
  }

  companion object {
    const val REACT_CLASS = "NativeGalleryGridView"
  }
}
