package com.frieb.wasticker

import android.app.Activity
import android.content.ComponentName
import android.os.Build
import android.os.Bundle
import android.service.quicksettings.TileService

/**
 * Invisible 1-frame foreground trampoline: fallback when Android 14–16 blocks starting
 * StickerCaptureWatcherService from a background Quick Settings Tile, and the widget's on/off switch.
 */
class WatcherToggleActivity : Activity() {
  companion object {
    /** Set by the homescreen widget: stop the watcher if it runs, otherwise start it. */
    const val EXTRA_TOGGLE = "com.frieb.wasticker.TOGGLE_WATCHER"
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    try {
      val toggle = intent?.getBooleanExtra(EXTRA_TOGGLE, false) == true
      if (toggle && StickerCaptureWatcherService.isRunning) {
        StickerCaptureWatcherService.stop(this)
      } else if (!StickerCaptureWatcherService.isRunning) {
        StickerCaptureWatcherService.start(this)
      }
      TileService.requestListeningState(
        applicationContext,
        ComponentName(applicationContext, StickerQuickTileService::class.java)
      )
    } catch (_: Exception) {}
    finish()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      overrideActivityTransition(OVERRIDE_TRANSITION_CLOSE, 0, 0)
    } else {
      @Suppress("DEPRECATION")
      overridePendingTransition(0, 0)
    }
  }
}
