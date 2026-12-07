package com.frieb.wasticker.system

import android.content.Context
import android.content.Intent
import android.os.Build
import com.frieb.wasticker.BuildConfig
import java.io.File

/**
 * Local crash log. Nothing leaves the phone on its own: the person decides to share
 * the report in Settings ("Fehlerbericht senden"), which opens the normal share sheet.
 */
object CrashLog {
  private const val LOG_FILE = "crash-log.txt"
  private const val UNSEEN_FLAG = "crash-unseen"

  private fun logFile(context: Context) = File(context.filesDir, LOG_FILE)
  private fun unseenFlag(context: Context) = File(context.filesDir, UNSEEN_FLAG)

  /** Wraps the default handler: write the report first, then let Android crash as before. */
  fun install(context: Context) {
    val app = context.applicationContext
    val previous = Thread.getDefaultUncaughtExceptionHandler()
    Thread.setDefaultUncaughtExceptionHandler { thread, error ->
      try {
        record(app, "Absturz (${thread.name})", error.toString(), CrashReport.stackOf(error))
      } catch (_: Throwable) {
        // Never let logging hide the real crash.
      }
      previous?.uncaughtException(thread, error)
    }
  }

  fun meta(context: Context): Map<String, String> = linkedMapOf(
    "App" to "${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})",
    "Gerät" to "${Build.MANUFACTURER} ${Build.MODEL}",
    "Android" to "${Build.VERSION.RELEASE} (SDK ${Build.VERSION.SDK_INT})",
    "Paket" to context.packageName
  )

  /** [markUnseen] = false for handled errors: logged for the report, but no "abgestürzt" hint. */
  @Synchronized
  fun record(context: Context, kind: String, message: String?, stack: String?, markUnseen: Boolean = true) {
    val entry = CrashReport.format(kind, message, stack, meta(context), System.currentTimeMillis())
    val file = logFile(context)
    val existing = if (file.exists()) file.readText() else null
    file.writeText(CrashReport.prepend(existing, entry))
    if (markUnseen) unseenFlag(context).writeText("1")
  }

  fun read(context: Context): String? = logFile(context).takeIf { it.exists() }?.readText()

  fun count(context: Context): Int = CrashReport.count(read(context))

  /** True once after a new report, until [markSeen]. Drives the "zuletzt abgestürzt" hint. */
  fun hasUnseen(context: Context): Boolean = unseenFlag(context).exists()

  fun markSeen(context: Context) {
    unseenFlag(context).delete()
  }

  fun clear(context: Context) {
    logFile(context).delete()
    unseenFlag(context).delete()
  }

  /** Plain-text share sheet with the whole log; null when there is nothing to send. */
  fun shareIntent(context: Context): Intent? {
    val log = read(context)?.takeIf { it.isNotBlank() } ?: return null
    val send = Intent(Intent.ACTION_SEND).apply {
      type = "text/plain"
      putExtra(Intent.EXTRA_SUBJECT, "Instant Sticker Fehlerbericht ${BuildConfig.VERSION_NAME}")
      putExtra(Intent.EXTRA_TEXT, log)
    }
    return Intent.createChooser(send, "Fehlerbericht senden").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
  }
}
