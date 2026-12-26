package com.frieb.wasticker.capture

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import com.frieb.wasticker.MainActivity
import com.frieb.wasticker.R

/** Notification that says why the Sticker-Magnet is not running; a tap opens the app. */
object MagnetHint {
  private const val CHANNEL = "sticker_watcher_hint"
  private const val NOTIF_ID = 49303

  /** False when notifications are switched off, so nothing was shown. */
  fun show(context: Context, title: String, text: String): Boolean {
    val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    val canNotify = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
      context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
    if (!canNotify || !nm.areNotificationsEnabled()) return false
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      nm.createNotificationChannel(
        NotificationChannel(CHANNEL, "Sticker-Magnet-Hinweise", NotificationManager.IMPORTANCE_DEFAULT).apply {
          description = "Wenn der Sticker-Magnet nicht von selbst starten kann"
        }
      )
    }
    val open = Intent(context, MainActivity::class.java).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    }
    val pending = PendingIntent.getActivity(
      context,
      7320,
      open,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(context, CHANNEL)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(context)
    }
    val notif = builder
      .setContentTitle(title)
      .setContentText(text)
      .setSmallIcon(R.drawable.ic_stat_magnet)
      .setColor(context.getColor(R.color.colorPrimary))
      .setContentIntent(pending)
      .setAutoCancel(true)
      .build()
    nm.notify(NOTIF_ID, notif)
    return true
  }
}
