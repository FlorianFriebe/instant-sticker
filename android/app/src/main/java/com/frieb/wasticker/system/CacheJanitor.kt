package com.frieb.wasticker.system

import android.content.Context
import com.frieb.wasticker.capture.CaptureFiles
import com.frieb.wasticker.capture.OverlayPrefs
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
      "crop_loupe_frames",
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
      "restore_projects",
      "backup_export",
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
    val app = context.applicationContext
    Thread(
      {
        val now = System.currentTimeMillis()
        runCatching { sweep(app.cacheDir, now) }
        runCatching {
          val listed = OverlayPrefs.getInbox(app).map { it.uriString }.toSet()
          CaptureFiles.sweep(CaptureFiles.dir(app), listed, now)
        }
      },
      "cache-janitor"
    )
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
      removed += sweepScratch(File(cacheDir, name), now)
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

  private fun sweepScratch(root: File, now: Long): Int {
    if (!root.isDirectory) return 0
    // Visit children before parents so empty folders can go during the same walk.
    return root.walkBottomUp().count { entry ->
      when {
        entry.isFile -> now - entry.lastModified() > SCRATCH_MAX_AGE_MS && entry.delete()
        entry != root && entry.isDirectory -> {
          entry.delete()
          false
        }
        else -> false
      }
    }
  }
}
