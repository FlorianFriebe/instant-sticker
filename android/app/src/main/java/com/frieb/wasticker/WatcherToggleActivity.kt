package com.frieb.wasticker

import android.app.Activity
import android.content.ComponentName
import android.os.Build
import android.os.Bundle
import android.service.quicksettings.TileService

/**
 * Invisible 1-frame foreground trampoline used ONLY as a fallback when Android 14–16
 * blocks starting StickerCaptureWatcherService directly from a background Quick Settings Tile.
 */
class WatcherToggleActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    try {
      if (!StickerCaptureWatcherService.isRunning) {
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
