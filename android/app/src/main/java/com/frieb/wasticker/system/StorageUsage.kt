package com.frieb.wasticker.system

import java.io.File

/**
 * "Speicherplatz" in the settings: how much the packs and the cache take, and emptying the cache.
 * Everything in the cache can be made again (Android may clear it at any time, too).
 */
object StorageUsage {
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
