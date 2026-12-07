package com.frieb.wasticker.media

import android.content.Context
import android.graphics.BitmapFactory
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.provider.OpenableColumns
import androidx.exifinterface.media.ExifInterface
import com.bumptech.glide.gifdecoder.GifHeaderParser
import com.frieb.wasticker.render.WebpAnimMuxer
import com.frieb.wasticker.render.WebpStickerEngine
import java.io.File
import java.nio.ByteBuffer

/** What a picked or shared file is: static image, GIF, animated WebP or video, with size and duration. */
object MediaInspector {

  fun inspect(
    context: Context,
    uri: Uri,
    mimeOverride: String? = null,
    fromShare: Boolean = false
  ): Map<String, Any> {
    val resolver = context.contentResolver
    val detectedMime = (mimeOverride ?: resolver.getType(uri) ?: guessMimeFromUri(uri)).lowercase()
    val displayName = queryDisplayName(context, uri) ?: (uri.lastPathSegment ?: "media")

    if (detectedMime.startsWith("video/") || displayName.lowercase().endsWith(".mp4") || displayName.lowercase().endsWith(".webm")) {
      val retriever = MediaMetadataRetriever()
      var w = 720
      var h = 1280
      var dur = 4000L
      try {
        if (uri.scheme == "file") {
          retriever.setDataSource(uri.path)
        } else {
          retriever.setDataSource(context, uri)
        }
        val rawW = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)?.toIntOrNull() ?: 720
        val rawH = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)?.toIntOrNull() ?: 1280
        val rot = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION)?.toIntOrNull() ?: 0
        if (rot == 90 || rot == 270) {
          w = rawH
          h = rawW
        } else {
          w = rawW
          h = rawH
        }
        dur = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 4000L
      } catch (_: Exception) {
      } finally {
        try {
          retriever.release()
        } catch (_: Exception) {}
      }

      return mapOf(
        "uri" to uri.toString(),
        "kind" to "video",
        "width" to w.coerceAtLeast(1),
        "height" to h.coerceAtLeast(1),
        "durationMs" to dur.coerceAtLeast(300L).toDouble(),
        "mimeType" to detectedMime.ifBlank { "video/mp4" },
        "displayName" to displayName,
        "fromShareIntent" to fromShare
      )
    }

    // Read header/bytes for GIF / Animated WebP check
    val headerBytes = openInputBytes(context, uri, maxBytes = 512 * 1024)
    if (headerBytes != null && WebpStickerEngine.isGifHeader(headerBytes)) {
      val fullBytes = openInputBytes(context, uri, maxBytes = 25 * 1024 * 1024) ?: headerBytes
      val header = GifHeaderParser().setData(ByteBuffer.wrap(fullBytes)).parseHeader()
      val frameCount = header.numFrames
      val w = header.width.coerceAtLeast(1)
      val h = header.height.coerceAtLeast(1)
      if (frameCount > 1) {
        // Estimate GIF duration cleanly
        val estDuration = (frameCount * 85L).coerceIn(500L, 20_000L)
        return mapOf(
          "uri" to uri.toString(),
          "kind" to "gif",
          "width" to w,
          "height" to h,
          "durationMs" to estDuration.toDouble(),
          "mimeType" to "image/gif",
          "displayName" to displayName,
          "fromShareIntent" to fromShare
        )
      }
    }

    if (headerBytes != null && WebpAnimMuxer.isAnimatedWebp(headerBytes)) {
      val fullBytes = openInputBytes(context, uri, maxBytes = 20 * 1024 * 1024) ?: headerBytes
      val frames = WebpAnimMuxer.decodeAnimatedWebpFrames(fullBytes)
      val w = frames.firstOrNull()?.bitmap?.width ?: 512
      val h = frames.firstOrNull()?.bitmap?.height ?: 512
      val dur = frames.sumOf { it.durationMs }.toLong().coerceAtLeast(500L)
      frames.forEach { if (!it.bitmap.isRecycled) it.bitmap.recycle() }
      return mapOf(
        "uri" to uri.toString(),
        "kind" to "gif",
        "width" to w,
        "height" to h,
        "durationMs" to dur.toDouble(),
        "mimeType" to "image/webp",
        "displayName" to displayName,
        "fromShareIntent" to fromShare
      )
    }

    // Static image bounds + EXIF orientation
    val opts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    openInputStreamAny(context, uri)?.use { BitmapFactory.decodeStream(it, null, opts) }
    var imgW = opts.outWidth.coerceAtLeast(1)
    var imgH = opts.outHeight.coerceAtLeast(1)
    try {
      openInputStreamAny(context, uri)?.use { s ->
        val exif = ExifInterface(s)
        val ori = exif.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
        if (ori == ExifInterface.ORIENTATION_ROTATE_90 || ori == ExifInterface.ORIENTATION_ROTATE_270) {
          val tmp = imgW
          imgW = imgH
          imgH = tmp
        }
      }
    } catch (_: Exception) {}

    return mapOf(
      "uri" to uri.toString(),
      "kind" to "static",
      "width" to imgW,
      "height" to imgH,
      "durationMs" to 0.0,
      "mimeType" to detectedMime.ifBlank { "image/jpeg" },
      "displayName" to displayName,
      "fromShareIntent" to fromShare
    )
  }

  private fun openInputStreamAny(context: Context, uri: Uri) =
    if (uri.scheme == "file" && uri.path != null) {
      File(uri.path!!).inputStream()
    } else {
      context.contentResolver.openInputStream(uri)
    }

  private fun openInputBytes(context: Context, uri: Uri, maxBytes: Int): ByteArray? {
    return try {
      openInputStreamAny(context, uri)?.use { stream ->
        val buf = ByteArray(minOf(maxBytes, 64 * 1024))
        val out = java.io.ByteArrayOutputStream()
        var total = 0
        while (total < maxBytes) {
          val toRead = minOf(buf.size, maxBytes - total)
          val n = stream.read(buf, 0, toRead)
          if (n <= 0) break
          out.write(buf, 0, n)
          total += n
        }
        out.toByteArray()
      }
    } catch (_: Exception) {
      null
    }
  }

  private fun guessMimeFromUri(uri: Uri): String {
    val p = uri.toString().lowercase()
    return when {
      p.endsWith(".gif") -> "image/gif"
      p.endsWith(".webp") -> "image/webp"
      p.endsWith(".png") -> "image/png"
      p.endsWith(".mp4") || p.endsWith(".mov") -> "video/mp4"
      p.endsWith(".webm") -> "video/webm"
      else -> "image/jpeg"
    }
  }

  fun queryDisplayName(context: Context, uri: Uri): String? {
    if (uri.scheme == "file") return uri.lastPathSegment
    return try {
      context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
        ?.use { c ->
          if (c.moveToFirst()) c.getString(0) else null
        }
    } catch (_: Exception) {
      null
    }
  }
}
