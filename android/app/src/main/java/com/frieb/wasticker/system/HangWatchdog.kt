package com.frieb.wasticker.system

import android.app.ActivityManager
import android.app.ApplicationExitInfo
import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import androidx.annotation.RequiresApi
import com.frieb.wasticker.R
import java.io.File

/**
 * Notes hangs in the local crash log (nothing leaves the phone):
 * - a watchdog thread sees when the main thread stops answering for 2 s or more and keeps its stack;
 * - on the next start, Android's own records are copied in (Android 11+): "App reagiert nicht" (ANR), and
 *   ends no code of ours can see, a crash in native code or a kill for lack of memory.
 * Stalls are logged without the "zuletzt abgestürzt" hint; a real ANR kill shows it like a crash.
 */
object HangWatchdog {
  private const val BEAT_MS = 500L

  /** New name since crashes name their place: what Android still keeps is copied once more, now readable. */
  private const val EXITS_SEEN_FILE = "exits-seen"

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
    Thread({ runCatching { copyExits(app) } }, "exit-history").apply { isDaemon = true }.start()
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

  /** Leaves a word for the next start about what the app was doing ([what], null = nothing special). */
  fun markBusy(
    context: Context,
    what: String?,
  ) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return
    runCatching {
      context.getSystemService(ActivityManager::class.java)?.setProcessStateSummary(what?.encodeToByteArray())
    }
  }

  /** Copies exits newer than the last one copied (Android 11+ keeps them for us). */
  private fun copyExits(app: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return
    val am = app.getSystemService(ActivityManager::class.java) ?: return
    val seenFile = File(app.filesDir, EXITS_SEEN_FILE)
    val seen = seenFile.takeIf { it.exists() }?.readText()?.trim()?.toLongOrNull() ?: 0L
    val exits =
      am
        .getHistoricalProcessExitReasons(app.packageName, 0, 10)
        .filter { it.timestamp > seen && kindOf(app, it) != null }
        .sortedBy { it.timestamp }
    if (exits.isEmpty()) return
    for (info in exits) {
      val trace =
        runCatching { info.traceInputStream?.use { it.readBytes() } }.getOrNull()?.let {
          if (info.reason == ApplicationExitInfo.REASON_ANR) {
            HangReports.mainThreadSection(it.decodeToString())
          } else {
            Tombstone.crashedThread(it) ?: HangReports.nativeFrames(it)
          }
        }
      val busy = info.processStateSummary?.decodeToString()?.ifEmpty { null }
      val message = HangReports.exitMessage(info.description, busy, info.pss, info.rss, info.timestamp)
      CrashLog.record(app, kindOf(app, info)!!, message, trace, markUnseen = !isHelper(app, info))
    }
    seenFile.writeText(exits.last().timestamp.toString())
  }

  @RequiresApi(Build.VERSION_CODES.R)
  private fun kindOf(app: Context, info: ApplicationExitInfo): String? =
    HangReports.exitKind(
      info.reason,
      inFront = info.importance <= ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND,
      helper = isHelper(app, info)
    )

  /** The process of the subject recognition ended; the app itself stayed open. */
  @RequiresApi(Build.VERSION_CODES.R)
  private fun isHelper(app: Context, info: ApplicationExitInfo) = info.processName != app.packageName
}
