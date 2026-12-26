package com.frieb.wasticker

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.ComponentName
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.database.ContentObserver
import android.database.Cursor
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.provider.MediaStore
import android.provider.Settings
import android.service.quicksettings.TileService
import androidx.core.content.ContextCompat
import com.frieb.wasticker.bridge.WaStickerShareHolder
import com.frieb.wasticker.capture.CaptureRules
import com.frieb.wasticker.capture.ExpressCatch
import com.frieb.wasticker.capture.MagnetScan
import com.frieb.wasticker.capture.OverlayPrefs
import com.frieb.wasticker.system.CrashLog
import java.util.concurrent.Executors

/**
 * Lightweight background MediaStore observer ("Sticker-Magnet-Modus").
 * Zero MediaProjection popups! Watches for native Samsung screenshots and
 * native Samsung screen recordings (ignoring regular camera photos), adds them
 * to the App Inbox, and displays a subtle tap-to-crop heads-up notification
 * (or auto-opens the Editor when enabled in Settings).
 */
class StickerCaptureWatcherService : Service() {

  companion object {
    @Volatile
    var isRunning: Boolean = false
      private set

    private const val CHANNEL_STATUS = "sticker_watcher_status"
    private const val CHANNEL_CAUGHT = "sticker_watcher_caught"
    private const val NOTIF_STATUS_ID = 49301
    const val NOTIF_CAUGHT_ID = 49302

    /** Wait before a capture that could not be kept is tried again. */
    private const val RETRY_MS = 2000L
    private const val ACTION_STOP = "com.frieb.wasticker.STOP_WATCHER"

    fun start(context: Context) {
      val intent = Intent(context, StickerCaptureWatcherService::class.java)
      ContextCompat.startForegroundService(context, intent)
    }

    fun startSafe(context: Context): Boolean {
      return try {
        start(context)
        true
      } catch (_: Exception) {
        false
      }
    }

    fun stop(context: Context) {
      OverlayPrefs.setMagnetWanted(context, false)
      val intent = Intent(context, StickerCaptureWatcherService::class.java).apply {
        action = ACTION_STOP
      }
      context.stopService(intent)
    }
  }

  /** A capture that waits in the inbox. */
  private data class Caught(val uri: Uri, val mimeType: String, val isVideo: Boolean)

  private val mainHandler = Handler(Looper.getMainLooper())
  private val ioExecutor = Executors.newSingleThreadExecutor()

  /** Only used on [ioExecutor]. */
  private val scan = MagnetScan()
  private val loggedProblems = HashSet<String>()
  private var startedAtSec: Long = 0L
  private var observer: ContentObserver? = null

  private val scanRunnable = Runnable {
    ioExecutor.execute { scanForNewCaptures() }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    startedAtSec = System.currentTimeMillis() / 1000L
    ensureNotificationChannels()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      OverlayPrefs.setMagnetWanted(this, false)
      stopSelf()
      return START_NOT_STICKY
    }

    if (!isRunning) {
      startedAtSec = System.currentTimeMillis() / 1000L
    }
    startAsForeground()
    isRunning = true
    OverlayPrefs.setMagnetWanted(this, true)
    registerMediaObserver()
    syncQuickTileAndJs()
    return START_STICKY
  }

  private fun ensureNotificationChannels() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    val statusCh = NotificationChannel(
      CHANNEL_STATUS,
      "Sticker-Magnet aktiv",
      NotificationManager.IMPORTANCE_LOW
    ).apply {
      description = "Zeigt an, dass der Sticker-Magnet-Modus im Hintergrund läuft"
      setShowBadge(false)
    }
    nm.createNotificationChannel(statusCh)

    val caughtCh = NotificationChannel(
      CHANNEL_CAUGHT,
      "Neuer Screenshot / Aufnahme",
      NotificationManager.IMPORTANCE_HIGH
    ).apply {
      description = "Schnell-Aktion zum Zuschneiden neuer Screenshots & Bildschirmaufnahmen"
    }
    nm.createNotificationChannel(caughtCh)
  }

  private fun startAsForeground() {
    val stopIntent = Intent(this, StickerCaptureWatcherService::class.java).apply {
      action = ACTION_STOP
    }
    val stopPending = PendingIntent.getService(
      this,
      1,
      stopIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val openIntent = Intent(this, MainActivity::class.java).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    }
    val openPending = PendingIntent.getActivity(
      this,
      2,
      openIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_STATUS)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }

    val notif = builder
      .setContentTitle("Sticker-Magnet an")
      .setSmallIcon(R.drawable.ic_stat_magnet)
      .setContentIntent(openPending)
      .addAction(
        Notification.Action.Builder(null, "Beenden", stopPending).build()
      )
      .setOngoing(true)
      .build()

    // specialUse, not dataSync: since Android 15 dataSync services are stopped after
    // 6 hours a day (the app crashes if they keep running), and watching for new
    // screenshots is no data transfer. Below Android 14 the manifest type applies.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      startForeground(
        NOTIF_STATUS_ID,
        notif,
        ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
      )
    } else {
      startForeground(NOTIF_STATUS_ID, notif)
    }
  }

  private fun registerMediaObserver() {
    if (observer != null) return
    val obs = object : ContentObserver(mainHandler) {
      override fun onChange(selfChange: Boolean, uri: Uri?) {
        super.onChange(selfChange, uri)
        // Debounce slightly so Samsung finishes flushing IS_PENDING -> 0
        mainHandler.removeCallbacks(scanRunnable)
        mainHandler.postDelayed(scanRunnable, 450L)
      }
    }
    observer = obs
    contentResolver.registerContentObserver(
      MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
      true,
      obs
    )
    contentResolver.registerContentObserver(
      MediaStore.Video.Media.EXTERNAL_CONTENT_URI,
      true,
      obs
    )
  }

  private fun scanForNewCaptures() {
    try {
      val collection = MediaStore.Files.getContentUri("external")
      val cols = mutableListOf(
        MediaStore.Files.FileColumns._ID,
        MediaStore.Files.FileColumns.MEDIA_TYPE,
        MediaStore.Files.FileColumns.MIME_TYPE,
        MediaStore.Files.FileColumns.DISPLAY_NAME,
        MediaStore.Files.FileColumns.DATE_ADDED
      )
      val hasRelPath = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
      val hasPending = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
      if (hasRelPath) cols.add(MediaStore.MediaColumns.RELATIVE_PATH)
      if (hasPending) cols.add(MediaStore.MediaColumns.IS_PENDING)

      val where = StringBuilder()
      where.append("(${MediaStore.Files.FileColumns.MEDIA_TYPE}=? OR ${MediaStore.Files.FileColumns.MEDIA_TYPE}=?)")
      where.append(" AND ${MediaStore.Files.FileColumns.DATE_ADDED}>=?")
      if (hasPending) {
        where.append(" AND ${MediaStore.MediaColumns.IS_PENDING}=0")
      }

      val args = arrayOf(
        MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE.toString(),
        MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO.toString(),
        (startedAtSec - 2L).toString()
      )
      val sort = "${MediaStore.Files.FileColumns.DATE_ADDED} DESC"

      val found = contentResolver.query(collection, cols.toTypedArray(), where.toString(), args, sort)?.use { c ->
        scan.fresh(captureRows(c))
      }.orEmpty()
      keepCaptures(found)
    } catch (e: Exception) {
      logProblem("Suche nach neuen Aufnahmen", e)
    }
  }

  private fun captureRows(c: Cursor): Sequence<MagnetScan.Row> {
    val idIdx = c.getColumnIndex(MediaStore.Files.FileColumns._ID)
    val typeIdx = c.getColumnIndex(MediaStore.Files.FileColumns.MEDIA_TYPE)
    val mimeIdx = c.getColumnIndex(MediaStore.Files.FileColumns.MIME_TYPE)
    val nameIdx = c.getColumnIndex(MediaStore.Files.FileColumns.DISPLAY_NAME)
    val relIdx = c.getColumnIndex(MediaStore.MediaColumns.RELATIVE_PATH)
    return generateSequence { if (c.moveToNext()) c else null }.map {
      MagnetScan.Row(
        id = it.getLong(idIdx),
        name = it.getString(nameIdx) ?: "",
        relPath = if (relIdx >= 0) it.getString(relIdx) ?: "" else "",
        mimeType = (it.getString(mimeIdx) ?: "").lowercase(),
        isVideo = it.getInt(typeIdx) == MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO
      )
    }
  }

  /** Keeps every capture (oldest first, so the inbox shows the newest on top) and offers the newest one. */
  private fun keepCaptures(captures: List<MagnetScan.Row>) {
    var newest: Caught? = null
    var retry = false
    for (row in captures) {
      try {
        keep(row)?.let { newest = it }
        scan.finished(row.id)
      } catch (e: Exception) {
        logProblem("Aufnahme übernehmen", e)
        if (scan.failed(row.id)) retry = true
      }
    }
    newest?.let { offer(it) }
    if (retry && isRunning) mainHandler.postDelayed(scanRunnable, RETRY_MS)
  }

  /** Express sticker or inbox. Returns the capture when it waits in the inbox, null when nothing is left to do. */
  private fun keep(row: MagnetScan.Row): Caught? {
    // "Nur bestimmte Apps": the app is in the file name (Samsung, Xiaomi …).
    val app = CaptureRules.appFromName(row.name)
    if (app != null) {
      OverlayPrefs.setAppValue(
        applicationContext,
        CaptureRules.SEEN_KEY,
        CaptureRules.addSeen(OverlayPrefs.getAppValue(applicationContext, CaptureRules.SEEN_KEY), app)
      )
    }
    val rules = CaptureRules.parse(OverlayPrefs.getAppValue(applicationContext, CaptureRules.RULES_KEY))
    if (!CaptureRules.allows(rules, app)) return null
    val collection = if (row.isVideo) {
      MediaStore.Video.Media.EXTERNAL_CONTENT_URI
    } else {
      MediaStore.Images.Media.EXTERNAL_CONTENT_URI
    }
    val uri = ContentUris.withAppendedId(collection, row.id)
    val express = rules.express && (!row.isVideo || rules.takeSound)
    if (express && ExpressCatch.save(applicationContext, uri, row.isVideo, rules.takeSound)) return null
    val mimeType = row.mimeType.ifBlank { if (row.isVideo) "video/mp4" else "image/png" }
    OverlayPrefs.addToInbox(applicationContext, uri.toString(), mimeType, fromMagnet = true)
    return Caught(uri, mimeType, row.isVideo)
  }

  /** Into the "Fehlerbericht", once per kind of problem while the service runs. */
  private fun logProblem(what: String, error: Exception) {
    if (!loggedProblems.add("$what ${error.javaClass.name}")) return
    runCatching {
      CrashLog.record(
        applicationContext,
        "magnet",
        "$what: ${error.message}",
        error.stackTraceToString(),
        markUnseen = false
      )
    }
  }

  /** Opens the newest capture or shows the notification; the others wait under "Aufnahmen". */
  private fun offer(caught: Caught) {
    val (uri, mimeType, isVideo) = caught
    WaStickerShareHolder.activeModule?.emitWatcherStateChanged(true)

    val autoOpen = OverlayPrefs.isAutoOpenEnabled(applicationContext)
    if (autoOpen && Settings.canDrawOverlays(applicationContext)) {
      WaStickerShareHolder.deliverCapturedUri(applicationContext, uri, mimeType)
      val openIntent = Intent(this, MainActivity::class.java).apply {
        addFlags(
          Intent.FLAG_ACTIVITY_NEW_TASK or
            Intent.FLAG_ACTIVITY_SINGLE_TOP or
            Intent.FLAG_ACTIVITY_CLEAR_TOP
        )
      }
      mainHandler.post {
        try {
          startActivity(openIntent)
        } catch (_: Exception) {
          showCaughtNotification(uri, mimeType, isVideo)
        }
      }
    } else {
      // Called on the IO thread, so the thumbnail can load here; posting a notification is thread-safe.
      showCaughtNotification(uri, mimeType, isVideo)
    }
  }

  private fun showCaughtNotification(uri: Uri, mimeType: String, isVideo: Boolean) {
    val openIntent = Intent(this, MainActivity::class.java).apply {
      action = Intent.ACTION_SEND
      type = mimeType
      putExtra(Intent.EXTRA_STREAM, uri)
      putExtra("com.frieb.wasticker.FROM_WATCHER", true)
      addFlags(
        Intent.FLAG_ACTIVITY_NEW_TASK or
          Intent.FLAG_ACTIVITY_SINGLE_TOP or
          Intent.FLAG_ACTIVITY_CLEAR_TOP or
          Intent.FLAG_GRANT_READ_URI_PERMISSION
      )
    }

    val pending = PendingIntent.getActivity(
      this,
      (System.currentTimeMillis() % 100000).toInt(),
      openIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_CAUGHT)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }

    // Compact (M2): one line and one button. Swiping it away means "later":
    // the capture already waits in the app's inbox.
    val title = if (isVideo) "Aufnahme als Sticker?" else "Screenshot als Sticker?"
    builder
      .setContentTitle(title)
      .setSmallIcon(R.drawable.ic_stat_magnet)
      .setColor(getColor(R.color.colorPrimary))
      .setContentIntent(pending)
      .setAutoCancel(true)
      .addAction(Notification.Action.Builder(null, "Sticker erstellen", pending).build())
    loadThumbnail(uri)?.let { builder.setLargeIcon(it) }
    val notif = builder.build()

    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    nm.notify(NOTIF_CAUGHT_ID, notif)
  }

  /** Small preview for the notification; null if the system can't make one. */
  private fun loadThumbnail(uri: Uri): android.graphics.Bitmap? {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return null
    return try {
      contentResolver.loadThumbnail(uri, android.util.Size(256, 256), null)
    } catch (_: Exception) {
      null
    }
  }

  private fun syncQuickTileAndJs() {
    try {
      TileService.requestListeningState(
        applicationContext,
        ComponentName(applicationContext, StickerQuickTileService::class.java)
      )
    } catch (_: Exception) {}
    WaStickerShareHolder.activeModule?.emitWatcherStateChanged(isRunning)
    StickerWidgets.updateAll(applicationContext)
  }

  override fun onDestroy() {
    isRunning = false
    mainHandler.removeCallbacks(scanRunnable)
    observer?.let {
      try {
        contentResolver.unregisterContentObserver(it)
      } catch (_: Exception) {}
    }
    observer = null
    syncQuickTileAndJs()
    super.onDestroy()
  }
}
