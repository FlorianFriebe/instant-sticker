package com.frieb.wasticker

import android.app.PendingIntent
import android.content.Intent
import android.graphics.drawable.Icon
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import com.frieb.wasticker.capture.OverlayPrefs

/**
 * Samsung / Android Quick Settings Toggle Tile ("Sticker-Magnet").
 * Toggles StickerCaptureWatcherService ON/OFF so native Samsung screenshots
 * and native Samsung screen recordings are automatically caught with zero popups.
 */
class StickerQuickTileService : TileService() {

  override fun onTileAdded() {
    super.onTileAdded()
    OverlayPrefs.setQuickTileAdded(this, true)
  }

  override fun onTileRemoved() {
    super.onTileRemoved()
    OverlayPrefs.setQuickTileAdded(this, false)
  }

  override fun onStartListening() {
    super.onStartListening()
    applyTileState(StickerCaptureWatcherService.isRunning)
  }

  override fun onClick() {
    super.onClick()
    val handleToggle = Runnable {
      if (StickerCaptureWatcherService.isRunning) {
        applyTileState(false)
        StickerCaptureWatcherService.stop(this)
      } else {
        applyTileState(true)
        val started = StickerCaptureWatcherService.startSafe(this)
        if (!started) {
          // Android 14/15/16 blocked FGS start from background tile -> invisible foreground trampoline
          launchForegroundTrampoline()
        }
      }
    }

    if (isLocked) {
      unlockAndRun(handleToggle)
    } else {
      handleToggle.run()
    }
  }

  private fun launchForegroundTrampoline() {
    try {
      val intent = Intent(this, WatcherToggleActivity::class.java).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        val pi = PendingIntent.getActivity(
          this,
          49309,
          intent,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        startActivityAndCollapse(pi)
      } else {
        @Suppress("DEPRECATION")
        startActivityAndCollapse(intent)
      }
    } catch (_: Exception) {
      applyTileState(false)
    }
  }

  private fun applyTileState(active: Boolean) {
    qsTile?.let { tile ->
      tile.state = if (active) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
      // Filled magnet while catching, outline when off (assets/brand/symbols/qs-tile-*.svg).
      val icon = if (active) R.drawable.ic_magnet else R.drawable.ic_magnet_outline
      tile.icon = Icon.createWithResource(this, icon)
      tile.label = "Sticker-Magnet"
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        tile.subtitle = if (active) "Aktiv" else "Aus"
      }
      tile.updateTile()
    }
  }
}
