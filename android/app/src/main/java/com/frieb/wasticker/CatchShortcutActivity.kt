package com.frieb.wasticker

import android.Manifest
import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.service.quicksettings.TileService
import android.widget.Toast
import com.frieb.wasticker.capture.CatchShortcuts

/**
 * Invisible target of the static "Sticker-Magnet an/aus" app shortcuts (res/xml/shortcuts.xml).
 * Samsung Modes & Routines ("App-Aktion"), Tasker and the launcher start it; it only switches
 * StickerCaptureWatcherService and never opens the app UI. Being a (translucent) activity makes
 * the foreground-service start allowed on Android 14+.
 */
class CatchShortcutActivity : Activity() {
  companion object {
    private const val CHANNEL_HINT = "sticker_watcher_hint"
    private const val NOTIF_HINT_ID = 49303
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    // Routines may fire while the phone is locked: run without waiting for an unlock.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) setShowWhenLocked(true)
    try {
      val outcome = CatchShortcuts.decide(
        intent?.action,
        StickerCaptureWatcherService.isRunning,
        hasMediaAccess()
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

  private fun granted(permission: String) =
    checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED

  /** Same rule as ActivityRequests.requestMediaPermissions: any visual media access counts. */
  private fun hasMediaAccess(): Boolean =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      granted(Manifest.permission.READ_MEDIA_IMAGES) ||
        granted(Manifest.permission.READ_MEDIA_VIDEO) ||
        (
          Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE &&
            granted(Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED)
          )
    } else {
      granted(Manifest.permission.READ_EXTERNAL_STORAGE)
    }

  /** Stays invisible: a notification that opens the app, or a toast if notifications are off. */
  private fun showPermissionHint() {
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    val canNotify = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
      granted(Manifest.permission.POST_NOTIFICATIONS)
    if (!canNotify || !nm.areNotificationsEnabled()) {
      Toast.makeText(applicationContext, CatchShortcuts.HINT_TITLE, Toast.LENGTH_LONG).show()
      return
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      nm.createNotificationChannel(
        NotificationChannel(CHANNEL_HINT, "Sticker-Magnet-Hinweise", NotificationManager.IMPORTANCE_DEFAULT).apply {
          description = "Wenn eine Routine den Sticker-Magnet nicht starten kann"
        }
      )
    }
    val open = Intent(this, MainActivity::class.java).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    }
    val pending = PendingIntent.getActivity(
      this,
      7320,
      open,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_HINT)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }
    val notif = builder
      .setContentTitle(CatchShortcuts.HINT_TITLE)
      .setContentText(CatchShortcuts.HINT_TEXT)
      .setSmallIcon(R.drawable.ic_stat_magnet)
      .setColor(getColor(R.color.colorPrimary))
      .setContentIntent(pending)
      .setAutoCancel(true)
      .build()
    nm.notify(NOTIF_HINT_ID, notif)
  }
}
