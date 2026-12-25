package com.frieb.wasticker.system

import android.app.ApplicationExitInfo
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Pure logic for logging hangs into the local crash log: when a stall of the main thread counts,
 * and which part of an Android ANR trace to keep. No Context, so it is covered by JVM tests;
 * the threads and system calls live in [HangWatchdog].
 */
object HangReports {
  /** The main thread did not answer for this long: noted as "Langsam". */
  const val SLOW_MS = 2_000L

  /** From here on it is a hang the person clearly felt (Android shows "reagiert nicht" at 5 s). */
  const val HANG_MS = 5_000L

  /** At most this many stalls per app run, so one bad loop cannot flood the log. */
  const val MAX_PER_RUN = 5

  /** Lines kept from the main thread's part of an ANR trace. */
  const val TRACE_LINES = 40

  /** Crash-log kind for a stall of [lagMs], or null when it was too short to note. */
  fun kindFor(lagMs: Long): String? =
    when {
      lagMs >= HANG_MS -> "Hänger (Haupt-Thread)"
      lagMs >= SLOW_MS -> "Langsam (Haupt-Thread)"
      else -> null
    }

  fun message(lagMs: Long): String = "Die App hat ${"%.1f".format(
    Locale.GERMANY,
    lagMs / 1000.0
  )} s nicht reagiert"

  /** The `"main"` thread block of an ANR trace (until the next blank line), at most [TRACE_LINES] lines. */
  fun mainThreadSection(
    trace: String,
    maxLines: Int = TRACE_LINES,
  ): String? {
    val lines = trace.lines()
    val start = lines.indexOfFirst { it.startsWith("\"main\"") }
    if (start < 0) return null
    val out = ArrayList<String>()
    for (i in start until lines.size) {
      if (i > start && lines[i].isBlank()) break
      out.add(lines[i])
      if (out.size >= maxLines) break
    }
    return out.joinToString("\n")
  }

  /**
   * Crash-log kind for how Android says the app ended (`ApplicationExitInfo.reason`), null when it is
   * nothing to report. Without memory Android clears apps in the background all the time, so that
   * only counts when the app was [inFront]. [helper]: only the process of the subject recognition ended.
   */
  fun exitKind(
    reason: Int,
    inFront: Boolean,
    helper: Boolean = false,
  ): String? =
    when (reason) {
      ApplicationExitInfo.REASON_CRASH -> if (helper) HELPER_CRASH else null
      ApplicationExitInfo.REASON_ANR -> "Hänger (App reagiert nicht)"
      ApplicationExitInfo.REASON_CRASH_NATIVE -> if (helper) HELPER_CRASH else "Absturz (nativer Code)"
      ApplicationExitInfo.REASON_LOW_MEMORY -> if (inFront && !helper) "Abbruch (zu wenig Speicher)" else null
      ApplicationExitInfo.REASON_SIGNALED -> if (inFront && !helper) "Abbruch (vom System beendet)" else null
      else -> null
    }

  private const val HELPER_CRASH = "Motiverkennung abgestürzt (App blieb offen)"

  /**
   * When it was ([atMs], the entry itself is written later), Android's own words, what the app was
   * [busy] with, and its memory at the end ([pssKb], [rssKb]; 0 = unknown).
   */
  fun exitMessage(
    description: String?,
    busy: String?,
    pssKb: Long,
    rssKb: Long,
    atMs: Long = 0,
  ): String =
    listOfNotNull(
      if (atMs > 0) "um ${SimpleDateFormat("dd.MM. HH:mm:ss", Locale.GERMANY).format(Date(atMs))} Uhr" else null,
      description?.takeIf { it.isNotBlank() } ?: "Android hat die App beendet",
      busy?.let { "dabei: $it" },
      if (pssKb > 0 || rssKb > 0) "Speicher ${pssKb / 1024} MB (rss ${rssKb / 1024} MB)" else null,
    ).joinToString(", ")

  /**
   * The readable lines of a native crash record that say where it happened: libraries, functions and
   * the signal. The record is binary and also holds memory contents, which stay out.
   */
  fun nativeFrames(
    record: ByteArray,
    maxLines: Int = TRACE_LINES,
  ): String? {
    val lines = LinkedHashSet<String>()
    val run = StringBuilder()
    for (byte in record + 0) {
      val c = byte.toInt()
      if (c in 0x20..0x7E) {
        run.append(c.toChar())
        continue
      }
      val text = run.toString().trim()
      run.setLength(0)
      if (text.length in 5..200 && NATIVE_LINE.containsMatchIn(text)) lines.add(text)
      if (lines.size >= maxLines) break
    }
    return lines.joinToString("\n").ifEmpty { null }
  }

  private val NATIVE_LINE = Regex("""\.so\b|^SIG[A-Z]+$|^_Z\w+|\w::\w""")

  /**
   * Follows one stall of the main thread from watchdog samples. Feed it the current lag on every
   * sample; it returns the finished stall (worst lag and the stack seen then) once the thread is back.
   */
  class StallTracker {
    data class Stall(
      val lagMs: Long,
      val stack: String?,
    )

    private var worstLag = 0L
    private var worstStack: String? = null
    private var reported = 0

    /** Forgets a stall in progress (the process was frozen, not the main thread). */
    fun reset() {
      worstLag = 0L
      worstStack = null
    }

    /** [stackNow] is only read when this sample is the worst of the stall so far. */
    fun sample(
      lagMs: Long,
      stackNow: () -> String?,
    ): Stall? {
      if (lagMs >= SLOW_MS) {
        if (lagMs > worstLag) {
          val firstHangSample = lagMs >= HANG_MS && worstLag < HANG_MS
          if (worstStack == null || firstHangSample) worstStack = stackNow()
          worstLag = lagMs
        }
        return null
      }
      if (worstLag == 0L) return null
      val done = Stall(worstLag, worstStack)
      worstLag = 0L
      worstStack = null
      if (reported >= MAX_PER_RUN) return null
      reported++
      return done
    }
  }
}
