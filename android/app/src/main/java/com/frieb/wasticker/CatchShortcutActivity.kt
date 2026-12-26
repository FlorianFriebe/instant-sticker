package com.frieb.wasticker

import android.app.Activity
import android.content.ComponentName
import android.os.Build
import android.os.Bundle
import android.service.quicksettings.TileService
import android.widget.Toast
import com.frieb.wasticker.capture.CatchShortcuts
import com.frieb.wasticker.capture.MagnetHint
import com.frieb.wasticker.capture.MagnetRestart

/**
 * Invisible target of the static "Sticker-Magnet an/aus" app shortcuts (res/xml/shortcuts.xml).
 * Samsung Modes & Routines ("App-Aktion"), Tasker and the launcher start it; it only switches
 * StickerCaptureWatcherService and never opens the app UI. Being a (translucent) activity makes
 * the foreground-service start allowed on Android 14+.
 */
class CatchShortcutActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    // Routines may fire while the phone is locked: run without waiting for an unlock.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) setShowWhenLocked(true)
    try {
      val outcome = CatchShortcuts.decide(
        intent?.action,
        StickerCaptureWatcherService.isRunning,
        MagnetRestart.hasMediaAccess(this)
      )
      when (outcome) {
        CatchShortcuts.Outcome.START -> StickerCaptureWatcherService.start(this)
        CatchShortcuts.Outcome.STOP -> StickerCaptureWatcherService.stop(this)
        CatchShortcuts.Outcome.NEEDS_PERMISSION -> showPermissionHint()
        else -> {}
      }
      CatchShortcuts.toastFor(outcome)?.let {
        Toast.makeText(applicationContext, it, Toast.LENGTH_SHORT).show()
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

  /** Stays invisible: a notification that opens the app, or a toast if notifications are off. */
  private fun showPermissionHint() {
    if (!MagnetHint.show(this, CatchShortcuts.HINT_TITLE, CatchShortcuts.HINT_TEXT)) {
      Toast.makeText(applicationContext, CatchShortcuts.HINT_TITLE, Toast.LENGTH_LONG).show()
    }
  }
}
