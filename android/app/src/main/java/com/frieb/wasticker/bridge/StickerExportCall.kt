package com.frieb.wasticker.bridge

import android.net.Uri
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.common.LifecycleState
import com.frieb.wasticker.render.ExportCancel
import com.frieb.wasticker.render.ExportCancelledException
import com.frieb.wasticker.render.ExportProgress
import com.frieb.wasticker.render.StickerTooLargeException
import com.frieb.wasticker.system.StickerNotices
import com.frieb.wasticker.system.StorageUsage
import java.io.File

/** createAndAddSticker on the worker thread: result, "Sticker fertig" notice and the error codes JS knows. */
internal object StickerExportCall {
  private const val STORAGE_LOW_MESSAGE =
    "Dein Handy ist fast voll. Lösch ein paar Fotos, Videos oder Apps und versuch es nochmal."

  fun run(
    context: ReactApplicationContext,
    options: ReadableMap,
    progress: ExportProgress,
    promise: Promise,
    cancel: ExportCancel = ExportCancel.current,
  ) {
    try {
      cancel.check()
      if (!hasRoom(context)) {
        promise.reject(
          "STORAGE_LOW",
          STORAGE_LOW_MESSAGE
        )
        return
      }
      val result = StickerCalls.createAndAddSticker(context, options, cancel.guard(progress), cancel)
      // "Sticker fertig": the user left the app while the sticker was being made.
      if (context.lifecycleState != LifecycleState.RESUMED) {
        val uri = result.getString("stickerUri")?.let { Uri.parse(it) }
        StickerNotices.showDone(
          context,
          result.getString("packName") ?: "Pack",
          uri?.path?.let { File(it) },
        )
      }
      promise.resolve(result)
    } catch (e: ExportCancelledException) {
      promise.reject("EXPORT_CANCELLED", "Abgebrochen", e)
    } catch (e: StickerTooLargeException) {
      promise.reject(
        "STICKER_TOO_LARGE",
        e.message,
        e,
        Arguments.createMap().apply {
          putInt("sizeKb", e.sizeBytes / 1024)
          putInt("limitKb", 500)
        },
      )
    } catch (e: Throwable) {
      if (StorageUsage.isNoSpace(e, context.filesDir.usableSpace)) {
        promise.reject("STORAGE_LOW", STORAGE_LOW_MESSAGE, e)
      } else {
        promise.reject("CREATE_STICKER_ERR", e.message ?: "Konvertierungsfehler", e)
      }
    }
  }

  /** Enough free space to save; when low, first frees cache that can be made again. */
  private fun hasRoom(context: ReactApplicationContext): Boolean {
    if (!StorageUsage.isLow(context.filesDir.usableSpace)) return true
    StorageUsage.freeUpCache(context.cacheDir)
    return !StorageUsage.isLow(context.filesDir.usableSpace)
  }
}
