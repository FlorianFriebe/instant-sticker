package com.frieb.wasticker.system

import android.content.Context
import java.io.File

/**
 * Clears old temporary files from the app cache once per app start, on a background thread.
 * Editor scratch files (cut-outs, still frames, rotated photos …) are only needed while a sticker is
 * being made, so anything older than a day goes. Gallery thumbnails are a real cache: they stay
 * until the folder grows past [THUMBS_MAX_BYTES], then the oldest go first.
 */
object CacheJanitor {
  const val SCRATCH_MAX_AGE_MS = 24L * 60L * 60L * 1000L
  const val THUMBS_MAX_BYTES = 150L * 1024L * 1024L

  /** Cache folders holding editor scratch files (see each writer for the name). */
  val SCRATCH_DIRS =
    listOf(
      "oriented",
      "cutouts",
      "stills",
      "clipboard",
      "slideshow",
      "camera",
      "canvas",
      "share",
      "shared_inputs",
      "trim_thumbs",
      "sticker_preview_frames",
      "incoming_pack",
      "restore_pack",
    )
  const val THUMBS_DIR = "gallery-thumbs"
  const val STILL_THUMBS_DIR = "sticker_stills"
  const val STILLS_MAX_BYTES = 50L * 1024L * 1024L

  /** One file as the planner sees it. */
  data class Entry(
    val path: String,
    val lastModified: Long,
    val size: Long,
  )

  /** Scratch files older than [maxAgeMs] at [now]. */
  fun staleScratch(
    entries: List<Entry>,
    now: Long,
    maxAgeMs: Long = SCRATCH_MAX_AGE_MS,
  ): List<Entry> = entries.filter { now - it.lastModified > maxAgeMs }

  /** Oldest thumbnails to delete so the rest fits into [maxBytes]. */
  fun thumbsOverBudget(
    entries: List<Entry>,
    maxBytes: Long = THUMBS_MAX_BYTES,
  ): List<Entry> {
    var total = entries.sumOf { it.size }
    if (total <= maxBytes) return emptyList()
    val out = ArrayList<Entry>()
    for (entry in entries.sortedBy { it.lastModified }) {
      if (total <= maxBytes) break
      out.add(entry)
      total -= entry.size
    }
    return out
  }

  /** Starts the sweep on its own thread; never throws into app start. */
  fun sweepInBackground(context: Context) {
    val cacheDir = context.applicationContext.cacheDir
    Thread({ runCatching { sweep(cacheDir, System.currentTimeMillis()) } }, "cache-janitor")
      .apply { priority = Thread.MIN_PRIORITY }
      .start()
  }

  /** Deletes stale scratch files and trims the thumbnail folders. Returns the number of files removed. */
  fun sweep(
    cacheDir: File,
    now: Long,
  ): Int {
    var removed = 0
    for (name in SCRATCH_DIRS) {
      val stale = staleScratch(entriesOf(File(cacheDir, name)), now)
      removed += delete(stale)
      removeEmptyDirs(File(cacheDir, name))
    }
    removed += delete(thumbsOverBudget(entriesOf(File(cacheDir, THUMBS_DIR))))
    removed += delete(thumbsOverBudget(entriesOf(File(cacheDir, STILL_THUMBS_DIR)), STILLS_MAX_BYTES))
    return removed
  }

  private fun entriesOf(dir: File): List<Entry> {
    if (!dir.isDirectory) return emptyList()
    return dir
      .walkTopDown()
      .filter { it.isFile }
      .map { Entry(it.path, it.lastModified(), it.length()) }
      .toList()
  }

  private fun delete(entries: List<Entry>): Int = entries.count { File(it.path).delete() }

  private fun removeEmptyDirs(root: File) {
    if (!root.isDirectory) return
    root
      .walkBottomUp()
      .filter { it != root && it.isDirectory && it.list().isNullOrEmpty() }
      .forEach { it.delete() }
  }
}
