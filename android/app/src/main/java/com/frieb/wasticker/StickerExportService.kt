package com.frieb.wasticker

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import com.frieb.wasticker.render.ExportCancel

/**
 * Keeps the app alive while an animated sticker is being made, so the export goes on when the person
 * leaves the app (Android freezes background apps otherwise). Shows "Sticker wird erstellt" with
 * progress and "Abbrechen". Type shortService (Android 14+): Android allows about 3 minutes, after
 * that the service ends and the export continues as a normal background task.
 */
class StickerExportService : Service() {
  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(
    intent: Intent?,
    flags: Int,
    startId: Int,
  ): Int {
    when (intent?.action) {
      ACTION_CANCEL -> {
        ExportCancel.current.request()
        return START_NOT_STICKY
      }
      ACTION_STOP -> {
        stopNow()
        return START_NOT_STICKY
      }
    }
    val notification = buildNotification(this, 0)
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        startForeground(NOTIF_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SHORT_SERVICE)
      } else {
        startForeground(NOTIF_ID, notification)
      }
    } catch (_: Exception) {
      // Not allowed right now (e.g. started from the background): export runs without it.
      stopSelf()
    }
    return START_NOT_STICKY
  }

  /** Android 14+: the short-service time is up. Must stop at once, the export keeps going. */
  override fun onTimeout(startId: Int) {
    stopNow()
  }

  private fun stopNow() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
      stopForeground(STOP_FOREGROUND_REMOVE)
    } else {
      @Suppress("DEPRECATION")
      stopForeground(true)
    }
    stopSelf()
  }

  companion object {
    private const val CHANNEL = "sticker_export"
    private const val NOTIF_ID = 49311
    private const val ACTION_CANCEL = "com.frieb.wasticker.EXPORT_CANCEL"
    private const val ACTION_STOP = "com.frieb.wasticker.EXPORT_STOP"

    @Volatile private var running = false

    /** Starts the service for an export; never throws. */
    fun start(context: Context) {
      runCatching {
        running = true
        ensureChannel(context)
        val intent = Intent(context, StickerExportService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          context.startForegroundService(intent)
        } else {
          context.startService(intent)
        }
      }
    }

    /** Ends the service after the export finished, failed or was cancelled; never throws. */
    fun stop(context: Context) {
      if (!running) return
      running = false
      runCatching {
        context.startService(Intent(context, StickerExportService::class.java).setAction(ACTION_STOP))
      }
    }

    /** Updates the progress bar in the notification (only while the service runs). */
    fun progress(
      context: Context,
      percent: Int,
    ) {
      runCatching {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (nm.activeNotifications.none { it.id == NOTIF_ID }) return
        nm.notify(NOTIF_ID, buildNotification(context, percent))
      }
    }

    private fun ensureChannel(context: Context) {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
      val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      nm.createNotificationChannel(
        NotificationChannel(CHANNEL, "Sticker wird erstellt", NotificationManager.IMPORTANCE_LOW).apply {
          description = "Fortschritt, solange ein bewegter Sticker gespeichert wird"
        },
      )
    }

    private fun buildNotification(
      context: Context,
      percent: Int,
    ): Notification {
      val open =
        PendingIntent.getActivity(
          context,
          NOTIF_ID,
          Intent(context, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
      val cancel =
        PendingIntent.getService(
          context,
          NOTIF_ID + 1,
          Intent(context, StickerExportService::class.java).setAction(ACTION_CANCEL),
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
      val builder =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          Notification.Builder(context, CHANNEL)
        } else {
          @Suppress("DEPRECATION")
          Notification.Builder(context)
        }
      @Suppress("DEPRECATION")
      return builder
        .setContentTitle("Sticker wird erstellt")
        .setContentText(if (percent > 0) "$percent %" else "Einen Moment …")
        .setSmallIcon(R.drawable.ic_stat_magnet)
        .setColor(context.getColor(R.color.colorPrimary))
        .setProgress(100, percent, percent <= 0)
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setContentIntent(open)
        .addAction(Notification.Action.Builder(null, "Abbrechen", cancel).build())
        .build()
    }
  }
}
