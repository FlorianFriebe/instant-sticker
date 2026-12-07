package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.util.Size
import java.io.File
import java.security.MessageDigest

/**
 * Small gallery tiles from Android's own thumbnails (MediaStore keeps them ready), saved once
 * as JPEG in the cache, so the grid never decodes full camera photos.
 */
object GalleryThumbnails {
  /** Longest side of a thumbnail in px: sharp enough for 2 columns, cheap at 6. */
  const val SIZE_PX = 320
  private const val DIR = "gallery-thumbs"
  private const val JPEG_QUALITY = 82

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
    return uris.map { uri ->
      runCatching {
        val file = File(dir, cacheName(uri, size))
        if (!file.exists() || file.length() == 0L) {
          val bitmap = context.contentResolver.loadThumbnail(Uri.parse(uri), Size(size, size), null)
          val tmp = File(dir, file.name + ".tmp")
          tmp.outputStream().use { bitmap.compress(Bitmap.CompressFormat.JPEG, JPEG_QUALITY, it) }
          bitmap.recycle()
          tmp.renameTo(file)
        }
        Uri.fromFile(file).toString()
      }.getOrDefault("")
    }
  }
}
