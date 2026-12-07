package com.frieb.wasticker.system

import java.io.PrintWriter
import java.io.StringWriter
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

/**
 * Pure formatting for the local crash log ("Fehlerbericht senden").
 * No Context, so it is covered by JVM unit tests; file I/O lives in [CrashLog].
 */
object CrashReport {
  /** Upper bound for the whole log; small enough to share as plain text. */
  const val MAX_CHARS = 48_000
  /** Upper bound for one entry, so one giant stack cannot push out every older report. */
  const val MAX_ENTRY_CHARS = 16_000
  const val SEPARATOR = "\n\n==========\n\n"

  fun timestamp(timeMillis: Long): String {
    val fmt = SimpleDateFormat("yyyy-MM-dd HH:mm:ss 'UTC'", Locale.US)
    fmt.timeZone = TimeZone.getTimeZone("UTC")
    return fmt.format(Date(timeMillis))
  }

  fun stackOf(t: Throwable): String {
    val sw = StringWriter()
    t.printStackTrace(PrintWriter(sw))
    return sw.toString().trimEnd()
  }

  /** One report: header lines (time, kind, device facts) then message and stack. */
  fun format(kind: String, message: String?, stack: String?, meta: Map<String, String>, timeMillis: Long): String {
    val sb = StringBuilder()
    sb.append("Zeit: ").append(timestamp(timeMillis)).append('\n')
    sb.append("Art: ").append(kind).append('\n')
    for ((k, v) in meta) sb.append(k).append(": ").append(v).append('\n')
    sb.append("Fehler: ").append(message?.takeIf { it.isNotBlank() } ?: "(keine Meldung)").append('\n')
    if (!stack.isNullOrBlank()) sb.append('\n').append(stack.trimEnd())
    val entry = sb.toString()
    return if (entry.length <= MAX_ENTRY_CHARS) entry else entry.take(MAX_ENTRY_CHARS) + "\n… (gekürzt)"
  }

  /** Puts [entry] first and drops the oldest whole entries until the log fits [maxChars]. */
  fun prepend(existing: String?, entry: String, maxChars: Int = MAX_CHARS): String {
    val entries = mutableListOf(entry)
    if (!existing.isNullOrBlank()) entries += existing.split(SEPARATOR).filter { it.isNotBlank() }
    while (entries.size > 1 && entries.joinToString(SEPARATOR).length > maxChars) {
      entries.removeAt(entries.lastIndex)
    }
    return entries.joinToString(SEPARATOR)
  }

  /** Number of reports in a log written by [prepend]. */
  fun count(log: String?): Int =
    if (log.isNullOrBlank()) 0 else log.split(SEPARATOR).count { it.isNotBlank() }
}
