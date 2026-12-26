package com.frieb.wasticker.capture

import android.content.Context
import android.content.Intent
import com.frieb.wasticker.StickerCaptureWatcherService
import com.frieb.wasticker.system.MediaAccess

/**
 * Brings the Sticker-Magnet back when it was on: after the phone restarted, after an app update,
 * and when the app is opened again (Android may have ended the service in between).
 */
object MagnetRestart {
  const val HINT_TITLE = "Sticker-Magnet ist aus"
  const val HINT_TEXT = "Tippen, dann läuft er wieder."

  enum class Outcome { START, NEEDS_PERMISSION, NOTHING }

  /** [wanted]: the person switched the Magnet on and never off again. */
  fun decide(action: String?, wanted: Boolean, running: Boolean, hasMediaAccess: Boolean): Outcome =
    when {
      action != Intent.ACTION_BOOT_COMPLETED && action != Intent.ACTION_MY_PACKAGE_REPLACED -> Outcome.NOTHING
      !wanted || running -> Outcome.NOTHING
      !hasMediaAccess -> Outcome.NEEDS_PERMISSION
      else -> Outcome.START
    }

  /** Phone restart or app update; a notification says so when the Magnet can't start. */
  fun afterSystemEvent(context: Context, action: String?) {
    val outcome = decide(
      action,
      OverlayPrefs.isMagnetWanted(context),
      StickerCaptureWatcherService.isRunning,
      hasMediaAccess(context)
    )
    when (outcome) {
      Outcome.START ->
        if (!StickerCaptureWatcherService.startSafe(context)) MagnetHint.show(context, HINT_TITLE, HINT_TEXT)
      Outcome.NEEDS_PERMISSION -> MagnetHint.show(context, CatchShortcuts.HINT_TITLE, CatchShortcuts.HINT_TEXT)
      Outcome.NOTHING -> {}
    }
  }

  /** The app is on screen, so Android allows the start. */
  fun whenAppOpens(context: Context) {
    if (!OverlayPrefs.isMagnetWanted(context) || StickerCaptureWatcherService.isRunning) return
    if (hasMediaAccess(context)) StickerCaptureWatcherService.startSafe(context)
  }

  /** Same rule as ActivityRequests.requestMediaPermissions: any visual media access counts. */
  fun hasMediaAccess(context: Context): Boolean = MediaAccess.of(context) != MediaAccess.NONE
}
