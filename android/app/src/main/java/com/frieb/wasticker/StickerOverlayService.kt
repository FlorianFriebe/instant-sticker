package com.frieb.wasticker

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.ImageReader
import android.media.MediaRecorder
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.os.Looper
import android.util.DisplayMetrics
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import java.io.File
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.abs
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Magnetically edge-docked floating capture pill over TikTok / any app.
 * - Shot: captures a crisp full-screen screenshot.
 * - Rec: optional 3-2-1 countdown, then 30fps hardware H.264 MP4 recording while
 *        shrunk to a subtle semi-transparent red edge capsule.
 * - Collect (+) toggle: stay over TikTok and queue multiple captures into the App Inbox
 *   without re-confirming MediaProjection!
 * - Countdown (3s) toggle: synced with OverlayPrefs (editable in App Settings too).
 */
class StickerOverlayService : Service() {

  companion object {
    private const val CHANNEL_ID = "instant_sticker_capture"
    private const val NOTIF_ID = 49201
    private const val EXTRA_RESULT_CODE = "result_code"
    private const val EXTRA_RESULT_DATA = "result_data"
    private const val ACTION_STOP = "com.frieb.wasticker.STOP_OVERLAY"
    private const val MAX_RECORD_MS = 30_000L

    fun buildStartIntent(context: Context, resultCode: Int, data: Intent): Intent =
      Intent(context, StickerOverlayService::class.java).apply {
        putExtra(EXTRA_RESULT_CODE, resultCode)
        putExtra(EXTRA_RESULT_DATA, data)
      }
  }

  private lateinit var windowManager: WindowManager
  private val mainHandler = Handler(Looper.getMainLooper())

  private var captureThread: HandlerThread? = null
  private var captureHandler: Handler? = null

  private var mediaProjection: MediaProjection? = null
  private var virtualDisplay: VirtualDisplay? = null
  private var imageReader: ImageReader? = null
  private var mediaRecorder: MediaRecorder? = null
  private var activeVideoFile: File? = null

  private var screenW = 1080
  private var screenH = 2400
  private var densityDpi = 420
  private var density = 3f

  private var pillContainer: LinearLayout? = null
  private var pillParams: WindowManager.LayoutParams? = null
  private var countdownBadge: TextView? = null

  private var btnShot: TextView? = null
  private var btnRec: TextView? = null
  private var btnCollect: TextView? = null
  private var btnCountdown: TextView? = null
  private var btnClose: TextView? = null

  private var isRecording = false
  private var isCountdownRunning = false
  private var isCapturingShot = false
  private var recordStartMs = 0L
  private var collectedCount = 0

  private val timerRunnable = object : Runnable {
    override fun run() {
      if (!isRecording) return
      val elapsed = System.currentTimeMillis() - recordStartMs
      btnRec?.text = "■ ${String.format("%.1f", elapsed / 1000f)}s"
      if (elapsed >= MAX_RECORD_MS) {
        stopRecordingAndDeliver()
      } else {
        mainHandler.postDelayed(this, 100L)
      }
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      stopSelf()
      return START_NOT_STICKY
    }

    val resultCode = intent?.getIntExtra(EXTRA_RESULT_CODE, -1) ?: -1
    val resultData: Intent? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      intent?.getParcelableExtra(EXTRA_RESULT_DATA, Intent::class.java)
    } else {
      @Suppress("DEPRECATION")
      intent?.getParcelableExtra(EXTRA_RESULT_DATA)
    }

    if (resultCode == -1 || resultData == null) {
      stopSelf()
      return START_NOT_STICKY
    }

    startAsForegroundService()
    windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
    readRealScreenMetrics()

    try {
      teardownProjection()
      val mpm = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
      val mp = mpm.getMediaProjection(resultCode, resultData)
      if (mp == null) {
        toast("Bildschirmaufnahme konnte nicht gestartet werden.")
        stopSelf()
        return START_NOT_STICKY
      }
      mediaProjection = mp

      val ht = HandlerThread("WaStickerCapture").apply { start() }
      captureThread = ht
      captureHandler = Handler(ht.looper)

      mp.registerCallback(
        object : MediaProjection.Callback() {
          override fun onStop() {
            mainHandler.post { stopSelf() }
          }
        },
        captureHandler
      )

      collectedCount = 0
      showFloatingPill()
    } catch (e: Exception) {
      toast("Startfehler: ${e.message}")
      stopSelf()
    }

    return START_NOT_STICKY
  }

  private fun startAsForegroundService() {
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val ch = NotificationChannel(
        CHANNEL_ID,
        "Instant Sticker Aufnahme",
        NotificationManager.IMPORTANCE_LOW
      )
      nm.createNotificationChannel(ch)
    }

    val stopIntent = Intent(this, StickerOverlayService::class.java).apply {
      action = ACTION_STOP
    }
    val stopPending = PendingIntent.getService(
      this,
      0,
      stopIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }

    val notif = builder
      .setContentTitle("Instant Sticker bereit")
      .setContentText("Shot oder Aufnahme über TikTok – tippe hier zum Beenden")
      .setSmallIcon(R.mipmap.ic_launcher)
      .setContentIntent(stopPending)
      .setOngoing(true)
      .build()

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(
        NOTIF_ID,
        notif,
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION
      )
    } else {
      startForeground(NOTIF_ID, notif)
    }
  }

  private fun readRealScreenMetrics() {
    val dm = resources.displayMetrics
    density = dm.density
    densityDpi = dm.densityDpi
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val bounds = windowManager.currentWindowMetrics.bounds
      screenW = bounds.width().coerceAtLeast(320)
      screenH = bounds.height().coerceAtLeast(320)
    } else {
      val outMetrics = DisplayMetrics()
      @Suppress("DEPRECATION")
      windowManager.defaultDisplay.getRealMetrics(outMetrics)
      screenW = outMetrics.widthPixels.coerceAtLeast(320)
      screenH = outMetrics.heightPixels.coerceAtLeast(320)
    }
  }

  private fun showFloatingPill() {
    removePillView()

    val bar = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      setPadding(dp(6), dp(5), dp(6), dp(5))
      background = GradientDrawable().apply {
        setColor(Color.argb(242, 14, 15, 18))
        cornerRadius = dp(999).toFloat()
        setStroke(dp(1), Color.rgb(44, 48, 58))
      }
      elevation = dp(10).toFloat()
    }

    val dragHandle = TextView(this).apply {
      text = "⋮⋮"
      textSize = 13f
      setTextColor(Color.rgb(148, 163, 184))
      setPadding(dp(4), dp(4), dp(5), dp(4))
    }

    val shotButton = makePillBtn("Shot", bg = Color.rgb(34, 197, 94), fg = Color.rgb(4, 24, 11)) {
      if (!isRecording && !isCapturingShot && !isCountdownRunning) {
        captureScreenshot()
      }
    }

    val recButton = makePillBtn("● Rec", bg = Color.rgb(32, 35, 43), fg = Color.rgb(248, 250, 252)) {
      if (isCapturingShot || isCountdownRunning) return@makePillBtn
      if (isRecording) {
        stopRecordingAndDeliver()
      } else {
        triggerRecordingWithOptionalCountdown()
      }
    }

    val collectButton = makePillBtn("+", bg = Color.rgb(32, 35, 43), fg = Color.rgb(148, 163, 184)) {
      if (isRecording || isCountdownRunning) return@makePillBtn
      val next = !OverlayPrefs.isCollectModeEnabled(this)
      OverlayPrefs.setCollectModeEnabled(this, next)
      refreshToggleStyles()
      toast(if (next) "Sammel-Modus AN (Pille bleibt offen)" else "Sammel-Modus AUS (direkt zum Editor)")
    }

    val countdownButton = makePillBtn("3s", bg = Color.rgb(32, 35, 43), fg = Color.rgb(148, 163, 184)) {
      if (isRecording || isCountdownRunning) return@makePillBtn
      val next = !OverlayPrefs.isCountdownEnabled(this)
      OverlayPrefs.setCountdownEnabled(this, next)
      refreshToggleStyles()
      toast(if (next) "3-2-1 Countdown AN" else "Countdown AUS (Sofortstart)")
    }

    val closeButton = makePillBtn("✕", bg = Color.rgb(46, 22, 26), fg = Color.rgb(248, 113, 113)) {
      if (isRecording) abortRecordingQuietly()
      stopSelf()
    }

    bar.addView(dragHandle)
    bar.addView(shotButton)
    bar.addView(spacer(dp(5)))
    bar.addView(recButton)
    bar.addView(spacer(dp(5)))
    bar.addView(collectButton)
    bar.addView(spacer(dp(4)))
    bar.addView(countdownButton)
    bar.addView(spacer(dp(4)))
    bar.addView(closeButton)

    val overlayType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
    } else {
      @Suppress("DEPRECATION")
      WindowManager.LayoutParams.TYPE_PHONE
    }

    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.WRAP_CONTENT,
      WindowManager.LayoutParams.WRAP_CONTENT,
      overlayType,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
      PixelFormat.TRANSLUCENT
    ).apply {
      gravity = Gravity.TOP or Gravity.START
      x = dp(10)
      y = dp(92)
    }

    var startX = 0
    var startY = 0
    var downRawX = 0f
    var downRawY = 0f
    dragHandle.setOnTouchListener { _, ev ->
      when (ev.actionMasked) {
        MotionEvent.ACTION_DOWN -> {
          startX = params.x
          startY = params.y
          downRawX = ev.rawX
          downRawY = ev.rawY
          true
        }
        MotionEvent.ACTION_MOVE -> {
          val dx = ev.rawX - downRawX
          val dy = ev.rawY - downRawY
          if (abs(dx) > 2f || abs(dy) > 2f) {
            params.x = (startX + dx).roundToInt().coerceIn(0, screenW - dp(64))
            params.y = (startY + dy).roundToInt().coerceIn(dp(28), screenH - dp(72))
            try { windowManager.updateViewLayout(bar, params) } catch (_: Exception) {}
          }
          true
        }
        MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
          snapPillToNearestEdge(bar, params)
          true
        }
        else -> false
      }
    }

    windowManager.addView(bar, params)
    pillContainer = bar
    pillParams = params
    btnShot = shotButton
    btnRec = recButton
    btnCollect = collectButton
    btnCountdown = countdownButton
    btnClose = closeButton
    refreshToggleStyles()
  }

  private fun snapPillToNearestEdge(bar: View, params: WindowManager.LayoutParams) {
    val barW = if (bar.width > 0) bar.width else dp(240)
    val midX = params.x + barW / 2
    val margin = dp(8)
    params.x = if (midX < screenW / 2) margin else (screenW - barW - margin).coerceAtLeast(margin)
    try { windowManager.updateViewLayout(bar, params) } catch (_: Exception) {}
  }

  private fun refreshToggleStyles() {
    val collectOn = OverlayPrefs.isCollectModeEnabled(this)
    val cdOn = OverlayPrefs.isCountdownEnabled(this)

    btnCollect?.text = if (collectedCount > 0) "+$collectedCount" else "+"
    (btnCollect?.background as? GradientDrawable)?.setColor(
      if (collectOn) Color.argb(65, 34, 197, 94) else Color.rgb(32, 35, 43)
    )
    btnCollect?.setTextColor(if (collectOn) Color.rgb(34, 197, 94) else Color.rgb(148, 163, 184))

    (btnCountdown?.background as? GradientDrawable)?.setColor(
      if (cdOn) Color.argb(65, 34, 197, 94) else Color.rgb(32, 35, 43)
    )
    btnCountdown?.setTextColor(if (cdOn) Color.rgb(34, 197, 94) else Color.rgb(148, 163, 184))
  }

  private fun captureScreenshot() {
    val mp = mediaProjection ?: run {
      stopSelf()
      return
    }
    isCapturingShot = true
    pillContainer?.visibility = View.INVISIBLE

    mainHandler.postDelayed({
      try {
        val capturedOnce = AtomicBoolean(false)
        val reader = ImageReader.newInstance(screenW, screenH, PixelFormat.RGBA_8888, 2)
        imageReader = reader

        reader.setOnImageAvailableListener({ r ->
          if (!capturedOnce.compareAndSet(false, true)) return@setOnImageAvailableListener
          val image = try { r.acquireLatestImage() } catch (_: Exception) { null }
          if (image == null) {
            mainHandler.post {
              isCapturingShot = false
              pillContainer?.visibility = View.VISIBLE
              toast("Screenshot fehlgeschlagen.")
            }
            return@setOnImageAvailableListener
          }

          try {
            val plane = image.planes[0]
            val buffer = plane.buffer
            val pixelStride = plane.pixelStride
            val rowStride = plane.rowStride
            val rowPadding = rowStride - pixelStride * image.width

            val fullBmp = Bitmap.createBitmap(
              image.width + rowPadding / pixelStride,
              image.height,
              Bitmap.Config.ARGB_8888
            )
            fullBmp.copyPixelsFromBuffer(buffer)
            val cleanBmp = if (fullBmp.width != image.width) {
              val cropped = Bitmap.createBitmap(fullBmp, 0, 0, image.width, image.height)
              fullBmp.recycle()
              cropped
            } else {
              fullBmp
            }

            val outFile = createCaptureFile("shot", "png")
            outFile.outputStream().use { cleanBmp.compress(Bitmap.CompressFormat.PNG, 95, it) }
            cleanBmp.recycle()

            mainHandler.post {
              releaseShotDisplayOnly()
              isCapturingShot = false
              handleCaptureFinished(outFile, "image/png")
            }
          } catch (e: Exception) {
            mainHandler.post {
              releaseShotDisplayOnly()
              isCapturingShot = false
              pillContainer?.visibility = View.VISIBLE
              toast("Screenshot-Fehler: ${e.message}")
            }
          } finally {
            image.close()
          }
        }, captureHandler)

        virtualDisplay = mp.createVirtualDisplay(
          "InstantStickerShot",
          screenW,
          screenH,
          densityDpi,
          DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
          reader.surface,
          null,
          captureHandler
        )
      } catch (e: Exception) {
        isCapturingShot = false
        pillContainer?.visibility = View.VISIBLE
        toast("Screenshot-Fehler: ${e.message}")
      }
    }, 95L)
  }

  private fun releaseShotDisplayOnly() {
    try { virtualDisplay?.release() } catch (_: Exception) {}
    virtualDisplay = null
    try { imageReader?.close() } catch (_: Exception) {}
    imageReader = null
  }

  private fun triggerRecordingWithOptionalCountdown() {
    if (!OverlayPrefs.isCountdownEnabled(this)) {
      startVideoRecording()
      return
    }
    isCountdownRunning = true
    pillContainer?.visibility = View.INVISIBLE
    showCountdownStep(3)
  }

  private fun showCountdownStep(sec: Int) {
    if (sec <= 0) {
      removeCountdownBadge()
      isCountdownRunning = false
      pillContainer?.visibility = View.VISIBLE
      startVideoRecording()
      return
    }
    showCountdownBadgeText(sec.toString())
    mainHandler.postDelayed({ showCountdownStep(sec - 1) }, 750L)
  }

  private fun showCountdownBadgeText(text: String) {
    if (countdownBadge == null) {
      val badge = TextView(this).apply {
        textSize = 54f
        gravity = Gravity.CENTER
        setTextColor(Color.WHITE)
        val size = dp(96)
        width = size
        height = size
        background = GradientDrawable().apply {
          shape = GradientDrawable.OVAL
          setColor(Color.argb(215, 14, 15, 18))
          setStroke(dp(3), Color.rgb(34, 197, 94))
        }
      }
      val overlayType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
      } else {
        @Suppress("DEPRECATION")
        WindowManager.LayoutParams.TYPE_PHONE
      }
      val lp = WindowManager.LayoutParams(
        WindowManager.LayoutParams.WRAP_CONTENT,
        WindowManager.LayoutParams.WRAP_CONTENT,
        overlayType,
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
          WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
        PixelFormat.TRANSLUCENT
      ).apply {
        gravity = Gravity.CENTER
      }
      windowManager.addView(badge, lp)
      countdownBadge = badge
    }
    countdownBadge?.text = text
  }

  private fun removeCountdownBadge() {
    countdownBadge?.let {
      try { windowManager.removeView(it) } catch (_: Exception) {}
    }
    countdownBadge = null
  }

  private fun startVideoRecording() {
    val mp = mediaProjection ?: run {
      stopSelf()
      return
    }
    try {
      val scale = min(1f, 720f / screenW.toFloat())
      val recW = ((screenW * scale).roundToInt() and -2).coerceAtLeast(320)
      val recH = ((screenH * scale).roundToInt() and -2).coerceAtLeast(320)

      val outFile = createCaptureFile("rec", "mp4")
      activeVideoFile = outFile

      val recorder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        MediaRecorder(this)
      } else {
        @Suppress("DEPRECATION")
        MediaRecorder()
      }

      recorder.setVideoSource(MediaRecorder.VideoSource.SURFACE)
      recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
      recorder.setVideoEncoder(MediaRecorder.VideoEncoder.H264)
      recorder.setVideoSize(recW, recH)
      recorder.setVideoFrameRate(30)
      recorder.setVideoEncodingBitRate(4_000_000)
      recorder.setOutputFile(outFile.absolutePath)
      recorder.prepare()

      virtualDisplay = mp.createVirtualDisplay(
        "InstantStickerRec",
        recW,
        recH,
        densityDpi,
        DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
        recorder.surface,
        null,
        captureHandler
      )

      recorder.start()
      mediaRecorder = recorder
      isRecording = true
      recordStartMs = System.currentTimeMillis()

      // Shrink to subtle semi-transparent red edge capsule while recording
      btnShot?.visibility = View.GONE
      btnCollect?.visibility = View.GONE
      btnCountdown?.visibility = View.GONE
      btnClose?.visibility = View.GONE
      pillContainer?.alpha = 0.78f
      btnRec?.text = "■ 0.0s"
      (btnRec?.background as? GradientDrawable)?.setColor(Color.rgb(220, 38, 38))
      btnRec?.setTextColor(Color.WHITE)
      pillContainer?.let { b -> pillParams?.let { p -> mainHandler.post { snapPillToNearestEdge(b, p) } } }

      mainHandler.postDelayed(timerRunnable, 100L)
    } catch (e: Exception) {
      abortRecordingQuietly()
      toast("Aufnahme-Fehler: ${e.message}")
      stopSelf()
    }
  }

  private fun stopRecordingAndDeliver() {
    if (!isRecording) return
    isRecording = false
    mainHandler.removeCallbacks(timerRunnable)

    val outFile = activeVideoFile
    val recorder = mediaRecorder
    mediaRecorder = null

    try { recorder?.stop() } catch (_: Exception) {} finally {
      try { recorder?.release() } catch (_: Exception) {}
    }

    try { virtualDisplay?.release() } catch (_: Exception) {}
    virtualDisplay = null

    // Restore full pill appearance
    btnShot?.visibility = View.VISIBLE
    btnCollect?.visibility = View.VISIBLE
    btnCountdown?.visibility = View.VISIBLE
    btnClose?.visibility = View.VISIBLE
    pillContainer?.alpha = 1f
    btnRec?.text = "● Rec"
    (btnRec?.background as? GradientDrawable)?.setColor(Color.rgb(32, 35, 43))
    btnRec?.setTextColor(Color.rgb(248, 250, 252))

    if (outFile != null && outFile.exists() && outFile.length() > 1024L) {
      handleCaptureFinished(outFile, "video/mp4")
    } else {
      toast("Aufnahme war zu kurz – bitte mindestens 1 Sek. laufen lassen.")
      if (!OverlayPrefs.isCollectModeEnabled(this)) stopSelf()
    }
  }

  private fun handleCaptureFinished(file: File, mimeType: String) {
    if (OverlayPrefs.isCollectModeEnabled(this)) {
      OverlayPrefs.addToInbox(applicationContext, file, mimeType)
      collectedCount++
      pillContainer?.visibility = View.VISIBLE
      refreshToggleStyles()
      toast("✓ Gesammelt (+$collectedCount) – liegt in deinen Aufnahmen bereit")
      return
    }

    // Standard mode: close pill & jump straight into the Editor!
    removePillView()
    teardownProjection()
    WaStickerShareHolder.deliverCapturedFile(applicationContext, file, mimeType)

    val openApp = Intent(this, MainActivity::class.java).apply {
      addFlags(
        Intent.FLAG_ACTIVITY_NEW_TASK or
          Intent.FLAG_ACTIVITY_SINGLE_TOP or
          Intent.FLAG_ACTIVITY_CLEAR_TOP
      )
    }
    startActivity(openApp)
    stopSelf()
  }

  private fun abortRecordingQuietly() {
    isRecording = false
    mainHandler.removeCallbacks(timerRunnable)
    try { mediaRecorder?.stop() } catch (_: Exception) {}
    try { mediaRecorder?.release() } catch (_: Exception) {}
    mediaRecorder = null
    activeVideoFile?.delete()
    activeVideoFile = null
  }

  private fun createCaptureFile(prefix: String, ext: String): File {
    val dir = File(cacheDir, "captures").apply {
      if (!exists()) mkdirs()
      listFiles()?.forEach { f ->
        if (System.currentTimeMillis() - f.lastModified() > 48L * 3600L * 1000L) {
          f.delete()
        }
      }
    }
    return File(dir, "${prefix}_${System.currentTimeMillis()}.$ext")
  }

  private fun makePillBtn(label: String, bg: Int, fg: Int, onClick: () -> Unit): TextView =
    TextView(this).apply {
      text = label
      textSize = 12f
      setPadding(dp(10), dp(7), dp(10), dp(7))
      setTextColor(fg)
      background = GradientDrawable().apply {
        setColor(bg)
        cornerRadius = dp(999).toFloat()
      }
      setOnClickListener { onClick() }
    }

  private fun spacer(widthPx: Int): View = View(this).apply {
    layoutParams = LinearLayout.LayoutParams(widthPx, 1)
  }

  private fun dp(v: Int): Int = (v * density).roundToInt()

  private fun toast(msg: String) {
    Toast.makeText(applicationContext, msg, Toast.LENGTH_SHORT).show()
  }

  private fun removePillView() {
    removeCountdownBadge()
    pillContainer?.let {
      try { windowManager.removeView(it) } catch (_: Exception) {}
    }
    pillContainer = null
    pillParams = null
  }

  private fun teardownProjection() {
    try { virtualDisplay?.release() } catch (_: Exception) {}
    virtualDisplay = null
    try { imageReader?.close() } catch (_: Exception) {}
    imageReader = null
    try { mediaProjection?.stop() } catch (_: Exception) {}
    mediaProjection = null
    try { captureThread?.quitSafely() } catch (_: Exception) {}
    captureThread = null
    captureHandler = null
  }

  override fun onDestroy() {
    if (isRecording) abortRecordingQuietly()
    isCountdownRunning = false
    mainHandler.removeCallbacksAndMessages(null)
    removePillView()
    teardownProjection()
    super.onDestroy()
  }
}
