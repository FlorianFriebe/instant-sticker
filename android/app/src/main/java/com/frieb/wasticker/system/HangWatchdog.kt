package com.frieb.wasticker.system

import android.app.ActivityManager
import android.app.ApplicationExitInfo
import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import com.frieb.wasticker.R
import java.io.File

/**
 * Notes hangs in the local crash log (nothing leaves the phone):
 * - a watchdog thread sees when the main thread stops answering for 2 s or more and keeps its stack;
 * - on the next start, Android's own "App reagiert nicht" (ANR) records are copied in (Android 11+).
 * Stalls are logged without the "zuletzt abgestürzt" hint; a real ANR kill shows it like a crash.
 */
object HangWatchdog {
  private const val BEAT_MS = 500L
  private const val ANR_SEEN_FILE = "anr-seen"

  @Volatile private var lastBeat = 0L

  fun install(context: Context) {
    val app = context.applicationContext
    val main = Handler(Looper.getMainLooper())
    lastBeat = SystemClock.uptimeMillis()
    val beat =
      object : Runnable {
        override fun run() {
          lastBeat = SystemClock.uptimeMillis()
          main.postDelayed(this, BEAT_MS)
        }
      }
    main.post(beat)
    Thread({ watch(app) }, "hang-watchdog").apply {
      isDaemon = true
      priority = Thread.MIN_PRIORITY
      start()
    }
    Thread({ runCatching { copyAnrs(app) } }, "anr-history").apply { isDaemon = true }.start()
  }

  private fun watch(app: Context) {
    val tracker = HangReports.StallTracker()
    val mainThread = Looper.getMainLooper().thread
    while (true) {
      val before = SystemClock.uptimeMillis()
      try {
        Thread.sleep(BEAT_MS)
      } catch (_: InterruptedException) {
        return
      }
      // The watchdog itself overslept: the whole process was frozen (e.g. cached in the background), not stuck.
      if (SystemClock.uptimeMillis() - before > HangReports.SLOW_MS) {
        lastBeat = SystemClock.uptimeMillis()
        tracker.reset()
        continue
      }
      val lag = SystemClock.uptimeMillis() - lastBeat - BEAT_MS
      val stall = tracker.sample(lag) { mainThread.stackTrace.joinToString("\n") { "\tat $it" } } ?: continue
      val kind = HangReports.kindFor(stall.lagMs) ?: continue
      runCatching { CrashLog.record(app, kind, HangReports.message(stall.lagMs), stall.stack, markUnseen = false) }
    }
  }

  /** Copies ANR exits newer than the last one copied (Android 11+ keeps them for us). */
  private fun copyAnrs(app: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return
    val am = app.getSystemService(ActivityManager::class.java) ?: return
    val seenFile = File(app.filesDir, ANR_SEEN_FILE)
    val seen = seenFile.takeIf { it.exists() }?.readText()?.trim()?.toLongOrNull() ?: 0L
    val anrs =
      am
        .getHistoricalProcessExitReasons(app.packageName, 0, 10)
        .filter { it.reason == ApplicationExitInfo.REASON_ANR && it.timestamp > seen }
        .sortedBy { it.timestamp }
    if (anrs.isEmpty()) return
    for (info in anrs) {
      val trace =
        runCatching { info.traceInputStream?.bufferedReader()?.use { it.readText() } }
          .getOrNull()
          ?.let { HangReports.mainThreadSection(it) }
      CrashLog.record(app, "Hänger (App reagiert nicht)", info.description ?: "Android hat die App beendet", trace)
    }
    seenFile.writeText(anrs.last().timestamp.toString())
  }
}
