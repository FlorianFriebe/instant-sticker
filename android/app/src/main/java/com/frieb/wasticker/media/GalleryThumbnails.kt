package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Process
import android.util.Size
import java.io.File
import java.security.MessageDigest
import java.util.concurrent.Callable
import java.util.concurrent.Executors

/**
 * Small gallery tiles from Android's own thumbnails (MediaStore keeps them ready), saved once
 * as JPEG in the cache, so the grid never decodes full camera photos.
 */
object GalleryThumbnails {
  /** Longest side of a thumbnail in px: sharp enough for 2 columns, cheap at 6. */
  const val SIZE_PX = 320
  private const val DIR = "gallery-thumbs"
  private const val JPEG_QUALITY = 82
  private const val MAX_WORKERS = 2

  private val pool by lazy {
    Executors.newFixedThreadPool(MAX_WORKERS) { runnable ->
      Thread(
        {
          runCatching { Process.setThreadPriority(Process.THREAD_PRIORITY_BACKGROUND) }
          runnable.run()
        },
        "gallery-thumb",
      ).apply { isDaemon = true }
    }
  }

  /** File name of the cached thumbnail for [uri] at [size] px. */
  fun cacheName(
    uri: String,
    size: Int,
  ): String {
    val digest = MessageDigest.getInstance("SHA-1").digest(uri.toByteArray())
    return digest.joinToString("") { "%02x".format(it) } + "_$size.jpg"
  }

  /** file:// URI of each thumbnail, in order; "" where Android has none (the tile then loads the photo). */
  fun forUris(
    context: Context,
    uris: List<String>,
    size: Int = SIZE_PX,
  ): List<String> {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return uris.map { "" }
    val dir = File(context.cacheDir, DIR).apply { mkdirs() }
    val results = MutableList(uris.size) { "" }
    val missing = mutableListOf<Int>()
    for (i in uris.indices) {
      val file = File(dir, cacheName(uris[i], size))
      if (file.exists() && file.length() > 0L) {
        results[i] = Uri.fromFile(file).toString()
      } else {
        missing.add(i)
      }
    }
    if (missing.size <= 1) {
      for (i in missing) results[i] = loadAndCache(context, dir, uris[i], size)
      return results
    }
    val futures =
      missing.map { idx ->
        idx to pool.submit(Callable { loadAndCache(context, dir, uris[idx], size) })
      }
    for ((idx, future) in futures) {
      results[idx] = runCatching { future.get() }.getOrDefault("")
    }
    return results
  }

  private fun loadAndCache(
    context: Context,
    dir: File,
    uri: String,
    size: Int,
  ): String =
    runCatching {
      val file = File(dir, cacheName(uri, size))
      if (!file.exists() || file.length() == 0L) {
        val bitmap = context.contentResolver.loadThumbnail(Uri.parse(uri), Size(size, size), null)
        val tmp = File(dir, "${file.name}.${System.nanoTime()}.tmp")
        try {
          tmp.outputStream().use { bitmap.compress(Bitmap.CompressFormat.JPEG, JPEG_QUALITY, it) }
          if (!tmp.renameTo(file)) tmp.delete()
        } finally {
          bitmap.recycle()
        }
      }
      Uri.fromFile(file).toString()
    }.getOrDefault("")
}
