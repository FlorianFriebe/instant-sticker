package com.frieb.wasticker.capture

import android.content.Context
import android.net.Uri
import java.io.File
import java.io.IOException

/**
 * Files behind "Aufnahmen" that only the app has (shared pictures). They lie outside the cache, so
 * neither Android nor "Zwischenspeicher leeren" takes them before the person is done with them.
 */
internal object CaptureFiles {
  /** A finished capture's file stays this long: the editor may still be open on it. */
  const val FINISHED_MAX_AGE_MS = 24L * 60L * 60L * 1000L

  fun dir(context: Context): File = File(context.filesDir, "captured_inbox").apply { mkdirs() }

  /** Moves a file out of the app cache to its place here; any other uri stays as it is. */
  fun adopt(context: Context, uri: Uri): Uri {
    val file = uri.path?.takeIf { uri.scheme == "file" }?.let(::File) ?: return uri
    if (!file.canonicalPath.startsWith(context.cacheDir.canonicalPath + File.separator)) return uri
    val target = File(dir(context), file.name)
    if (!file.renameTo(target)) {
      try {
        file.copyTo(target, overwrite = true)
      } catch (e: IOException) {
        target.delete()
        throw e
      }
      file.delete()
    }
    target.setLastModified(System.currentTimeMillis())
    return Uri.fromFile(target)
  }

  /** Deletes files no capture in [listed] (uris) points to any more. Returns how many. */
  fun sweep(dir: File, listed: Set<String>, now: Long): Int {
    val kept = listed.map { it.removePrefix("file://") }.toSet()
    return dir.listFiles().orEmpty().count {
      it.isFile && it.path !in kept && now - it.lastModified() > FINISHED_MAX_AGE_MS && it.delete()
    }
  }
}
