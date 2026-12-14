package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import com.frieb.wasticker.render.StickerGeometry
import com.frieb.wasticker.render.WebpAnimMuxer
import java.io.File

/**
 * Frame strip of "Trimmen → Frames": every frame the sticker will be made from, read exactly as
 * the export reads it, each as a small picture with its start time (ms in the source).
 */
object FrameStrip {
  /** Longer side of a strip picture (px). */
  private const val THUMB_PX = 96

  /** Decode size for video frames: small, the strip only needs thumbnails. */
  private const val VIDEO_DECODE_PX = 160

  class Frame(val atMs: Long, val file: File)

  /** Start time of each frame: [startMs] plus the durations before it. */
  fun startTimes(durations: List<Int>, startMs: Long): List<Long> {
    var at = startMs
    return durations.map { d ->
      val t = at
      at += d.coerceAtLeast(1)
      t
    }
  }

  fun read(context: Context, uri: Uri, kind: String, startMs: Long, endMs: Long): List<Frame> {
    val frames: List<Pair<Bitmap, Int>> = if (kind == "gif") {
      val raw = MediaFrames.openInputBytes(context, uri) ?: return emptyList()
      when {
        StickerGeometry.isGifHeader(raw) -> MediaFrames.extractGifFrames(raw, startMs, endMs)
        WebpAnimMuxer.isAnimatedWebp(raw) -> MediaFrames.extractAnimatedWebpFrames(raw, startMs, endMs)
        else -> emptyList()
      }
    } else {
      MediaFrames.extractVideoFrames(context, uri, startMs, endMs, maxDecodeDim = VIDEO_DECODE_PX)
    }
    val dir = File(context.cacheDir, "frame_strip").apply {
      if (exists()) listFiles()?.forEach { it.delete() } else mkdirs()
    }
    val stamp = System.currentTimeMillis()
    val times = startTimes(frames.map { it.second }, startMs)
    return try {
      frames.mapIndexed { i, (bmp, _) ->
        val scale = THUMB_PX.toFloat() / maxOf(bmp.width, bmp.height, 1)
        val small = if (scale < 1f) {
          Bitmap.createScaledBitmap(
            bmp,
            maxOf(1, (bmp.width * scale).toInt()),
            maxOf(1, (bmp.height * scale).toInt()),
            true
          )
        } else {
          bmp
        }
        val file = File(dir, "f_${stamp}_$i.jpg")
        file.outputStream().use { small.compress(Bitmap.CompressFormat.JPEG, 70, it) }
        if (small !== bmp && !small.isRecycled) small.recycle()
        Frame(times[i], file)
      }
    } finally {
      frames.forEach { (b, _) -> if (!b.isRecycled) b.recycle() }
    }
  }
}
