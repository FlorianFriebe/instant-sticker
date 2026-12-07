package com.frieb.wasticker.bridge

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.frieb.wasticker.StickerExportService
import com.frieb.wasticker.render.ExportProgress

/** Events from WaStickerModule to JS (DeviceEventEmitter); dropped while no JS instance runs. */
internal class JsEvents(
  private val reactContext: ReactApplicationContext,
) {
  fun emit(
    event: String,
    payload: Any?,
  ) {
    try {
      if (reactContext.hasActiveReactInstance()) {
        reactContext
          .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit(event, payload)
      }
    } catch (_: Exception) {
    }
  }

  /** Export progress for the ring in "Sticker wird erstellt" and the export notice, at most every 2 %. */
  fun exportProgress(): ExportProgress {
    var lastPercent = -1
    return ExportProgress { fraction, phase, done, total ->
      val percent = (fraction * 100).toInt()
      if (percent - lastPercent >= 2 || phase == "read") {
        lastPercent = percent
        StickerExportService.progress(reactContext, percent)
        emit(
          "onExportProgress",
          Arguments.createMap().apply {
            putDouble("fraction", fraction.toDouble())
            putString("phase", phase)
            putInt("done", done)
            putInt("total", total)
          },
        )
      }
    }
  }
}
