package com.frieb.wasticker

import android.app.PendingIntent
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

/**
 * Samsung / Android Quick Settings Tile ("Instant Sticker").
 * Pulling down the shade over TikTok and tapping this tile launches the
 * floating live Photo & GIF crop overlay directly on top of TikTok.
 */
class StickerQuickTileService : TileService() {

  override fun onStartListening() {
    super.onStartListening()
    qsTile?.let { tile ->
      tile.state = Tile.STATE_INACTIVE
      tile.label = "Instant Sticker"
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        tile.subtitle = "Shot & Aufnahme"
      }
      tile.updateTile()
    }
  }

  override fun onClick() {
    super.onClick()
    val launchIntent = ProjectionPermissionActivity.createLaunchIntent(this)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      val pi = PendingIntent.getActivity(
        this,
        49202,
        launchIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      startActivityAndCollapse(pi)
    } else {
      @Suppress("DEPRECATION")
      startActivityAndCollapse(launchIntent)
    }
  }
}
