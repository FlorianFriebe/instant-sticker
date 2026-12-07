package com.frieb.wasticker.bridge

import android.content.Context
import android.graphics.Bitmap
import com.facebook.react.bridge.ReadableMap
import com.frieb.wasticker.render.ExportCancel
import com.frieb.wasticker.render.ExportCancelledException
import com.frieb.wasticker.render.ExportProgress
import com.frieb.wasticker.render.WebpStickerEngine.EncodedStickerOutput
import java.util.concurrent.ExecutionException
import java.util.concurrent.Executors
import java.util.concurrent.FutureTask
import java.util.concurrent.TimeUnit
import java.util.concurrent.TimeoutException

/**
 * "Sticker schon bei Weiter bauen": while the preview is open (pack and emoji still to choose),
 * the real sticker is made in the background. "Speichern" then takes it ([take]) instead of
 * starting over, or waits for the rest of it with the progress ring. One sticker at a time; a
 * new request or closing the preview ([discard]) stops the one before.
 */
internal object PreparedSticker {

  private val executor = Executors.newSingleThreadExecutor()

  private class Job(val key: String) {
    val cancel = ExportCancel()
    lateinit var task: FutureTask<EncodedStickerOutput>

    /** Progress goes to the save's ring only while a save waits for this job. */
    @Volatile var listener: ExportProgress? = null

    @Volatile var last: FloatArray? = null

    @Volatile var lastPhase: String = "read"
  }

  private var job: Job? = null

  /** Key that matches the request of [options] (see [StickerJobKey]). */
  fun keyOf(options: ReadableMap): String = StickerJobKey.of(options.toHashMap())

  /** Starts making the sticker of [options] unless the same one is already on its way. */
  fun prepare(context: Context, options: ReadableMap) {
    val key = keyOf(options)
    synchronized(this) {
      val old = job
      if (old != null && old.key == key && !old.cancel.isRequested) return
      drop(old)
      val next = Job(key)
      val relay = ExportProgress { fraction, phase, done, total ->
        next.cancel.check()
        next.last = floatArrayOf(fraction, done.toFloat(), total.toFloat())
        next.lastPhase = phase
        next.listener?.report(fraction, phase, done, total)
      }
      next.task = FutureTask { StickerCalls.encodeSticker(context, options, relay) }
      job = next
      executor.execute(next.task)
    }
  }

  /** The preview closed: stop and forget the prepared sticker. */
  fun discard() {
    synchronized(this) {
      drop(job)
      job = null
    }
  }

  /**
   * The prepared sticker for [key], waiting for it if it is still being made; null when there is
   * none (the caller makes it afresh). [progress] gets the job's progress while waiting; [cancel]
   * ("Abbrechen") stops the job and throws [ExportCancelledException].
   */
  fun take(key: String, progress: ExportProgress, cancel: ExportCancel): EncodedStickerOutput? {
    val j = synchronized(this) { job?.takeIf { it.key == key && !it.cancel.isRequested } } ?: return null
    j.last?.let { progress.report(it[0], j.lastPhase, it[1].toInt(), it[2].toInt()) }
    j.listener = progress
    try {
      while (true) {
        try {
          val out = j.task.get(150, TimeUnit.MILLISECONDS)
          // The job keeps its own copy, so "Pack voll → Ersetzen" can take it again.
          return out.copy(previewBitmap = out.previewBitmap.copy(Bitmap.Config.ARGB_8888, false))
        } catch (_: TimeoutException) {
          if (cancel.isRequested) {
            forget(j)
            throw ExportCancelledException()
          }
        }
      }
    } catch (e: ExecutionException) {
      val cause = e.cause ?: e
      if (cancel.isRequested || cause !is ExportCancelledException) forget(j)
      if (cause is ExportCancelledException && !cancel.isRequested) return null
      throw cause
    } finally {
      j.listener = null
    }
  }

  private fun forget(j: Job) {
    synchronized(this) {
      if (job === j) {
        drop(j)
        job = null
      }
    }
  }

  private fun drop(j: Job?) {
    j ?: return
    j.cancel.request()
    if (j.task.isDone) {
      try {
        val bmp = j.task.get().previewBitmap
        if (!bmp.isRecycled) bmp.recycle()
      } catch (_: Exception) {}
    }
  }
}
