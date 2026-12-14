package com.frieb.wasticker.system

import android.system.ErrnoException
import android.system.OsConstants
import java.io.File
import java.io.IOException

/**
 * "Speicherplatz" in the settings: how much the packs and the cache take, and emptying the cache.
 * Everything in the cache can be made again (Android may clear it at any time, too).
 */
object StorageUsage {
  /** Below this much free space a new sticker is not saved (it could end up half written). */
  const val LOW_SPACE_BYTES = 40L * 1024L * 1024L

  /** Scratch files younger than this stay when space runs low: the sticker being made may need them. */
  const val RECENT_SCRATCH_MS = 60L * 60L * 1000L

  /** True when [freeBytes] is too little to save a sticker safely. */
  fun isLow(freeBytes: Long): Boolean = freeBytes < LOW_SPACE_BYTES

  /** Detects an exhausted volume even when the export passed the initial free-space check. */
  fun isNoSpace(error: Throwable, freeBytes: Long): Boolean {
    val errno = if (error is IOException) error.cause else error
    return (errno is ErrnoException && errno.errno == OsConstants.ENOSPC) ||
      (error is IOException && isLow(freeBytes))
  }

  /**
   * Space is low: frees what can be made again without touching the sticker in progress.
   * All gallery thumbnails go, and editor scratch files older than [RECENT_SCRATCH_MS].
   * Returns the bytes freed.
   */
  fun freeUpCache(
    cacheDir: File,
    now: Long = System.currentTimeMillis(),
  ): Long {
    var freed = clear(File(cacheDir, CacheJanitor.THUMBS_DIR))
    for (name in CacheJanitor.SCRATCH_DIRS) {
      val dir = File(cacheDir, name)
      if (!dir.isDirectory) continue
      dir
        .walkBottomUp()
        .filter { it.isFile && now - it.lastModified() > RECENT_SCRATCH_MS }
        .forEach { file ->
          val size = file.length()
          if (file.delete()) freed += size
        }
    }
    return freed
  }

  /** Bytes of all files below [dir]; 0 when it does not exist. */
  fun sizeOf(dir: File): Long {
    if (!dir.exists()) return 0L
    return dir.walkTopDown().filter { it.isFile }.sumOf { it.length() }
  }

  /** Deletes everything inside [dir] (the folder itself stays). Returns the bytes freed. */
  fun clear(dir: File): Long {
    val children = dir.listFiles() ?: return 0L
    var freed = 0L
    for (child in children) {
      val size = sizeOf(child)
      if (child.deleteRecursively()) freed += size
    }
    return freed
  }
}
