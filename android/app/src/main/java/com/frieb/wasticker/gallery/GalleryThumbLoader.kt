/** RAM-first gallery thumbnail loader with LIFO priority queue and immediate CancellationSignal. */
package com.frieb.wasticker.gallery

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.os.CancellationSignal
import android.os.Handler
import android.os.Looper
import android.os.Process
import android.util.LruCache
import android.util.Size
import java.util.concurrent.BlockingQueue
import java.util.concurrent.LinkedBlockingDeque
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean

/** Handle returned for an in-flight thumbnail load; cancelling aborts MediaStore decode immediately. */
class ThumbLoadHandle(
  private val signal: CancellationSignal,
  private val cancelled: AtomicBoolean,
  private val task: Runnable,
  private val queue: BlockingQueue<Runnable>,
) {
  fun cancel() {
    if (cancelled.compareAndSet(false, true)) {
      queue.remove(task)
      runCatching { signal.cancel() }
    }
  }
}

/**
 * Single-decode RAM-first thumbnail pipeline for [GalleryGridView]:
 * - Decodes directly via `ContentResolver.loadThumbnail` into an in-memory [LruCache] (no JPEG disk re-encode).
 * - Uses a LIFO deque on background-priority threads so newly visible tiles always jump to the front.
 * - Cancels in-flight decodes immediately via [CancellationSignal] when a ViewHolder recycles.
 */
object GalleryThumbLoader {
  private const val MAX_CACHE_KB = 48 * 1024
  private const val WORKER_COUNT = 3
  private val BUCKETS = intArrayOf(320, 288, 224, 160)

  private val mainHandler = Handler(Looper.getMainLooper())

  /** RAM bitmap cache sized to ~1/6 of app heap (capped at 48 MB, holding ~300–500 thumbnails). */
  private val cache: LruCache<String, Bitmap> by lazy {
    val maxKb = (Runtime.getRuntime().maxMemory() / 1024L).toInt()
    val sizeKb = (maxKb / 6).coerceIn(8 * 1024, MAX_CACHE_KB)
    object : LruCache<String, Bitmap>(sizeKb) {
      override fun sizeOf(
        key: String,
        value: Bitmap,
      ): Int = (value.allocationByteCount / 1024).coerceAtLeast(1)
    }
  }

  /** LIFO work queue: newest scroll-into-view tiles always execute ahead of stale ones. */
  private class LifoQueue : LinkedBlockingDeque<Runnable>() {
    override fun offer(e: Runnable): Boolean = offerFirst(e)

    override fun offer(
      e: Runnable,
      timeout: Long,
      unit: TimeUnit,
    ): Boolean = offerFirst(e, timeout, unit)
  }

  private val queue = LifoQueue()

  private val executor =
    ThreadPoolExecutor(
      WORKER_COUNT,
      WORKER_COUNT,
      30L,
      TimeUnit.SECONDS,
      queue,
    ) { runnable ->
      Thread(
        {
          runCatching { Process.setThreadPriority(Process.THREAD_PRIORITY_BACKGROUND) }
          runnable.run()
        },
        "gallery-thumb-ram",
      ).apply { isDaemon = true }
    }.apply { allowCoreThreadTimeOut(true) }

  fun cacheKey(
    id: String,
    bucketPx: Int,
  ): String = "$id@$bucketPx"

  /** Synchronous O(1) RAM cache lookup for exact [bucketPx]. */
  fun getCached(
    id: String,
    bucketPx: Int,
  ): Bitmap? {
    val bmp = cache.get(cacheKey(id, bucketPx))
    return if (bmp != null && !bmp.isRecycled) bmp else null
  }

  /** Synchronous O(1) fallback lookup for any cached bucket of [id] (instant zoom continuity). */
  fun getAnyCached(id: String): Bitmap? {
    for (b in BUCKETS) {
      val bmp = cache.get(cacheKey(id, b))
      if (bmp != null && !bmp.isRecycled) return bmp
    }
    return null
  }

  /** Decodes a thumbnail on the LIFO background pool and delivers it on the main thread unless cancelled. */
  fun load(
    context: Context,
    item: GalleryItem,
    bucketPx: Int,
    onReady: (Bitmap?) -> Unit,
  ): ThumbLoadHandle {
    val appContext = context.applicationContext
    val signal = CancellationSignal()
    val cancelled = AtomicBoolean(false)
    val key = cacheKey(item.id, bucketPx)

    val task =
      Runnable {
        if (cancelled.get()) return@Runnable
        val existing = cache.get(key)
        val bitmap =
          if (existing != null && !existing.isRecycled) {
            existing
          } else {
            decodeThumbnail(appContext, item, bucketPx, signal)?.also { decoded ->
              if (!decoded.isRecycled) cache.put(key, decoded)
            }
          }
        if (cancelled.get()) return@Runnable
        mainHandler.post {
          if (!cancelled.get()) onReady(bitmap)
        }
      }

    executor.execute(task)
    return ThumbLoadHandle(signal, cancelled, task, queue)
  }

  /** Clears the RAM cache (e.g. under extreme memory pressure). */
  fun trimMemory() {
    cache.evictAll()
  }

  private fun decodeThumbnail(
    context: Context,
    item: GalleryItem,
    sizePx: Int,
    signal: CancellationSignal,
  ): Bitmap? {
    val uri = Uri.parse(item.uri)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      val thumb =
        runCatching {
          context.contentResolver.loadThumbnail(uri, Size(sizePx, sizePx), signal)
        }.getOrNull()
      if (thumb != null) return thumb
    }
    if (signal.isCanceled) return null
    return if (item.kind == "video") {
      decodeVideoFrame(context, uri, sizePx)
    } else {
      decodeSubsampledImage(context, uri, sizePx)
    }
  }

  private fun decodeVideoFrame(
    context: Context,
    uri: Uri,
    sizePx: Int,
  ): Bitmap? =
    runCatching {
      val mmr = MediaMetadataRetriever()
      try {
        mmr.setDataSource(context, uri)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
          mmr.getScaledFrameAtTime(-1L, MediaMetadataRetriever.OPTION_CLOSEST_SYNC, sizePx, sizePx)
        } else {
          mmr.getFrameAtTime(-1L, MediaMetadataRetriever.OPTION_CLOSEST_SYNC)
        }
      } finally {
        mmr.release()
      }
    }.getOrNull()

  private fun decodeSubsampledImage(
    context: Context,
    uri: Uri,
    sizePx: Int,
  ): Bitmap? =
    runCatching {
      val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
      if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null
      var sample = 1
      val halfW = bounds.outWidth / 2
      val halfH = bounds.outHeight / 2
      while (halfW / sample >= sizePx && halfH / sample >= sizePx) {
        sample *= 2
      }
      val opts =
        BitmapFactory.Options().apply {
          inSampleSize = sample
          inPreferredConfig = Bitmap.Config.RGB_565
        }
      context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, opts) }
    }.getOrNull()
}
