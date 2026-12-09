package com.frieb.wasticker.system

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.os.Build
import com.frieb.wasticker.MainActivity
import com.frieb.wasticker.R
import java.io.File

/** "Sticker fertig": a notice when a sticker was saved while the app was not on screen. */
internal object StickerNotices {

  const val CHANNEL_DONE = "sticker_done"
  const val NOTIF_DONE_ID = 49310

  /** Text of the notice: where the sticker went. */
  fun doneText(packName: String): String = "In „$packName“ gespeichert. Tippen, um ihn zu WhatsApp hinzuzufügen."

  private fun ensureChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    nm.createNotificationChannel(
      NotificationChannel(CHANNEL_DONE, "Sticker fertig", NotificationManager.IMPORTANCE_DEFAULT).apply {
        description = "Meldet, wenn ein Sticker im Hintergrund fertig geworden ist"
      }
    )
  }

  /** Shows the notice; a tap brings the app (and its save sheet) back. Never throws. */
  fun showDone(context: Context, packName: String, stickerFile: File?) {
    try {
      ensureChannel(context)
      val open = Intent(context, MainActivity::class.java).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      }
      val pending = PendingIntent.getActivity(
        context,
        NOTIF_DONE_ID,
        open,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        Notification.Builder(context, CHANNEL_DONE)
      } else {
        @Suppress("DEPRECATION")
        Notification.Builder(context)
      }
      builder
        .setContentTitle("Sticker fertig")
        .setContentText(doneText(packName))
        .setSmallIcon(R.drawable.ic_stat_magnet)
        .setColor(context.getColor(R.color.colorPrimary))
        .setContentIntent(pending)
        .setAutoCancel(true)
      stickerFile?.takeIf { it.exists() }?.let { f ->
        BitmapFactory.decodeFile(f.absolutePath)?.let { builder.setLargeIcon(it) }
      }
      val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      nm.notify(NOTIF_DONE_ID, builder.build())
    } catch (_: Exception) {
      // A missing notification permission must never break saving.
    }
  }
}
