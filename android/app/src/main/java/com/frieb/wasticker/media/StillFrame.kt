package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import android.media.MediaMetadataRetriever
import android.net.Uri
import com.frieb.wasticker.render.StickerGeometry
import com.frieb.wasticker.render.WebpAnimMuxer
import java.io.File
import java.io.FileOutputStream

/** "Als Standbild": one frame of a video, GIF or animated WebP as a PNG, for a static sticker. */
internal object StillFrame {

  /** Writes the frame shown at [atMs] to the cache and returns the file. */
  fun write(context: Context, uri: Uri, kind: String, atMs: Long): File {
    val bitmap = read(context, uri, kind, atMs) ?: throw IllegalArgumentException("Bild konnte nicht gelesen werden.")
    val dir = File(context.cacheDir, "stills").apply { mkdirs() }
    dir.listFiles()?.forEach { it.delete() }
    val out = File(dir, "still_${System.currentTimeMillis()}.png")
    FileOutputStream(out).use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
    bitmap.recycle()
    return out
  }

  /** Reads a frame without writing to the shared still-frame cache. */
  fun read(context: Context, uri: Uri, kind: String, atMs: Long): Bitmap? {
    val at = atMs.coerceAtLeast(0L)
    return when (kind) {
      "video" -> videoFrame(context, uri, at)
      "gif" -> animatedFrame(context, uri, at)
      else -> MediaFrames.decodeOrientedBitmap(context, uri)
    }
  }

  /** Short-lived loupe images have their own cache so editor stills stay available. */
  fun writeLoupeFrame(context: Context, uri: Uri, kind: String, atMs: Long): Uri? {
    val bitmap = read(context, uri, kind, atMs) ?: return null
    try {
      val dir = File(context.cacheDir, "crop_loupe_frames").apply { mkdirs() }
      val file = File.createTempFile("frame_", ".png", dir)
      try {
        file.outputStream().use { out ->
          check(bitmap.compress(Bitmap.CompressFormat.PNG, 100, out))
        }
      } catch (e: Exception) {
        file.delete()
        throw e
      }
      dir.listFiles()?.filter { it != file }?.sortedByDescending { it.lastModified() }
        ?.drop(5)?.forEach { it.delete() }
      return Uri.fromFile(file)
    } finally {
      bitmap.recycle()
    }
  }

  private fun videoFrame(context: Context, uri: Uri, atMs: Long): Bitmap? {
    val retriever = MediaMetadataRetriever()
    return try {
      if (uri.scheme == "file" && uri.path != null) {
        retriever.setDataSource(uri.path)
      } else {
        retriever.setDataSource(context, uri)
      }
      retriever.getFrameAtTime(atMs * 1000L, MediaMetadataRetriever.OPTION_CLOSEST)
    } finally {
      try {
        retriever.release()
      } catch (_: Exception) {}
    }
  }

  private fun animatedFrame(context: Context, uri: Uri, atMs: Long): Bitmap? {
    val raw = MediaFrames.openInputBytes(context, uri) ?: return null
    val frames = when {
      StickerGeometry.isGifHeader(raw) -> MediaFrames.extractGifFrames(raw, atMs, atMs + 1)
      WebpAnimMuxer.isAnimatedWebp(raw) -> MediaFrames.extractAnimatedWebpFrames(raw, atMs, atMs + 1)
      else -> return MediaFrames.decodeOrientedBitmap(context, uri)
    }
    val first = frames.firstOrNull()?.first
    frames.drop(1).forEach { (b, _) -> if (!b.isRecycled) b.recycle() }
    return first
  }
}
