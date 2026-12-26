package com.frieb.wasticker.capture

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import com.frieb.wasticker.StickerCaptureWatcherService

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
  fun hasMediaAccess(context: Context): Boolean {
    fun granted(permission: String) = context.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      granted(Manifest.permission.READ_MEDIA_IMAGES) ||
        granted(Manifest.permission.READ_MEDIA_VIDEO) ||
        (
          Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE &&
            granted(Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED)
          )
    } else {
      granted(Manifest.permission.READ_EXTERNAL_STORAGE)
    }
  }
}
