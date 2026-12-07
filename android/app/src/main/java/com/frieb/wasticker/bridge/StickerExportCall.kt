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
import java.io.File

/** createAndAddSticker on the worker thread: result, "Sticker fertig" notice and the error codes JS knows. */
internal object StickerExportCall {
  fun run(
    context: ReactApplicationContext,
    options: ReadableMap,
    progress: ExportProgress,
    promise: Promise,
    cancel: ExportCancel = ExportCancel.current,
  ) {
    try {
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
      promise.reject("CREATE_STICKER_ERR", e.message ?: "Konvertierungsfehler", e)
    }
  }
}
