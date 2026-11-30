package com.frieb.wasticker

import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

/**
 * Samsung / Android Quick Settings Toggle Tile ("Sticker-Fang").
 * Toggles StickerCaptureWatcherService ON/OFF so native Samsung screenshots
 * and native Samsung screen recordings are automatically caught with zero popups.
 */
class StickerQuickTileService : TileService() {

  override fun onStartListening() {
    super.onStartListening()
    refreshTileState()
  }

  override fun onClick() {
    super.onClick()
    if (StickerCaptureWatcherService.isRunning) {
      StickerCaptureWatcherService.stop(this)
    } else {
      StickerCaptureWatcherService.start(this)
    }
    refreshTileState()
  }

  private fun refreshTileState() {
    val active = StickerCaptureWatcherService.isRunning
    qsTile?.let { tile ->
      tile.state = if (active) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
      tile.label = "Sticker-Fang"
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        tile.subtitle = if (active) "Aktiv" else "Aus"
      }
      tile.updateTile()
    }
  }
}
