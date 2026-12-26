package com.frieb.wasticker.bridge

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import com.frieb.wasticker.StickerCaptureWatcherService
import com.frieb.wasticker.StickerWidgets
import com.frieb.wasticker.capture.CaptureFiles
import com.frieb.wasticker.capture.CaptureRules
import com.frieb.wasticker.capture.OverlayPrefs
import com.frieb.wasticker.media.MediaInspector
import com.frieb.wasticker.media.NewStickerSources
import com.frieb.wasticker.media.SharedBatch
import com.frieb.wasticker.packs.IncomingPack
import java.io.File
import java.util.concurrent.Executors

/** Media shared to the app (and Sticker-Magnet taps) waiting until JS is ready to open them. */
object WaStickerShareHolder {
  @Volatile
  var pendingMedia: Map<String, Any>? = null

  @Volatile
  var activeModule: WaStickerModule? = null

  /** Tab requested by a widget tap ("create" / "packs"), until JS picks it up. */
  @Volatile
  var pendingTab: String? = null

  /** Why the last shared, dropped or caught file could not be opened, until JS shows it. */
  @Volatile
  var pendingError: String? = null

  /** Keeps the reason for JS (cold start) and tells a running app right away. */
  private fun reportFailure(
    context: Context,
    error: Throwable,
  ) {
    val message = SharedMediaFailure.message(error, context.filesDir.usableSpace)
    pendingError = message
    activeModule?.emitSharedMediaFailed(message)
  }

  private val ioExecutor = Executors.newSingleThreadExecutor()

  fun deliverCapturedUri(context: Context, uri: Uri, mimeType: String) {
    val appCtx = context.applicationContext
    ioExecutor.execute {
      try {
        val info = CaptureRules.mediaForEditor(
          appCtx,
          MediaInspector.inspect(appCtx, uri, mimeOverride = mimeType, fromShare = true)
        )
        pendingMedia = info
        activeModule?.emitSharedMedia(info)
      } catch (e: Exception) {
        reportFailure(appCtx, e)
      }
    }
  }

  fun handleIncomingIntent(context: Context, intent: Intent?) {
    if (intent == null) return
    intent.getStringExtra(StickerWidgets.EXTRA_OPEN_TAB)?.let { tab ->
      intent.removeExtra(StickerWidgets.EXTRA_OPEN_TAB)
      pendingTab = tab
      activeModule?.emitOpenTab(tab)
      return
    }
    if (handleIncomingPack(context, intent)) return
    if (intent.action == Intent.ACTION_SEND_MULTIPLE) {
      handleMultiple(context, intent)
      return
    }
    if (intent.action != Intent.ACTION_SEND) return
    val mime = intent.type ?: ""
    if (!mime.startsWith("image/") && !mime.startsWith("video/")) return

    val streamUri: Uri? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
    } else {
      @Suppress("DEPRECATION")
      intent.getParcelableExtra(Intent.EXTRA_STREAM)
    } ?: intent.clipData?.let { if (it.itemCount > 0) it.getItemAt(0).uri else null }

    if (streamUri == null) return

    val fromWatcher = intent.getBooleanExtra("com.frieb.wasticker.FROM_WATCHER", false)
    if (fromWatcher) {
      // "Sticker machen" is a notification action, which does not dismiss the notification by itself.
      (context.getSystemService(Context.NOTIFICATION_SERVICE) as android.app.NotificationManager)
        .cancel(StickerCaptureWatcherService.NOTIF_CAUGHT_ID)
    }
    val appCtx = context.applicationContext
    ioExecutor.execute {
      try {
        val targetUri = if (fromWatcher && streamUri.scheme == "content") {
          streamUri
        } else {
          Uri.fromFile(copyUriToSharedCache(appCtx, streamUri, mime))
        }
        val inspected = MediaInspector.inspect(appCtx, targetUri, mimeOverride = mime, fromShare = true)
        val info = if (fromWatcher) CaptureRules.mediaForEditor(appCtx, inspected) else inspected
        pendingMedia = info
        activeModule?.emitSharedMedia(info)
      } catch (e: Exception) {
        reportFailure(appCtx, e)
      }
    }
  }

  /**
   * Copies [uris] to [CaptureFiles] and puts them in the Sticker-Magnet inbox, oldest first,
   * so the inbox (newest on top) keeps their order. Runs on the calling thread.
   * Returns the first failure (the other files are still queued), or null.
   */
  fun queueInInbox(context: Context, uris: List<Uri>, fallbackMime: String): Throwable? {
    val appCtx = context.applicationContext
    val resolver = appCtx.contentResolver
    var firstFailure: Throwable? = null
    for (uri in uris.asReversed()) {
      try {
        val itemMime = resolver.getType(uri) ?: fallbackMime
        if (!NewStickerSources.isEditableMime(itemMime)) continue
        val file = copyUriTo(CaptureFiles.dir(appCtx), appCtx, uri, itemMime)
        OverlayPrefs.addToInbox(appCtx, Uri.fromFile(file).toString(), itemMime)
      } catch (e: Exception) {
        if (firstFailure == null) firstFailure = e
      }
    }
    return firstFailure
  }

  /**
   * Several images or videos shared at once: the first opens in the editor, the
   * others wait in the Sticker-Magnet inbox ("Aufnahmen").
   */

  private fun handleMultiple(context: Context, intent: Intent) {
    val mime = intent.type ?: ""
    if (!NewStickerSources.isEditableMime(mime) && mime != "*/*") return
    val uris: List<Uri> = (
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri::class.java)
      } else {
        @Suppress("DEPRECATION")
        intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM)
      }
      )?.filterNotNull()
      ?: intent.clipData?.let { clip -> (0 until clip.itemCount).mapNotNull { clip.getItemAt(it).uri } }
      ?: return
    val shared = SharedBatch.limit(uris)
    if (shared.isEmpty()) return
    val appCtx = context.applicationContext
    val resolver = appCtx.contentResolver
    ioExecutor.execute {
      val queueFailure = queueInInbox(appCtx, shared.drop(1), mime)
      try {
        val first = shared.first()
        val firstMime = resolver.getType(first) ?: mime
        val file = copyUriToSharedCache(appCtx, first, firstMime)
        val info = MediaInspector.inspect(appCtx, Uri.fromFile(file), mimeOverride = firstMime, fromShare = true)
        pendingMedia = info
        activeModule?.emitSharedMedia(info)
        if (queueFailure != null) reportFailure(appCtx, queueFailure)
      } catch (e: Exception) {
        reportFailure(appCtx, e)
      }
    }
  }

  /** "Pack empfangen": a pack file opened (VIEW) or shared (SEND) to the app. */
  private fun handleIncomingPack(context: Context, intent: Intent): Boolean {
    val mime = intent.type ?: ""
    if (mime !in IncomingPack.MIME_TYPES) return false
    val uri: Uri = when (intent.action) {
      Intent.ACTION_VIEW -> intent.data
      Intent.ACTION_SEND -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
      } else {
        @Suppress("DEPRECATION")
        intent.getParcelableExtra(Intent.EXTRA_STREAM)
      }
      else -> null
    } ?: return false
    val appCtx = context.applicationContext
    ioExecutor.execute {
      IncomingPack.stage(appCtx, uri)
      activeModule?.emitIncomingPack()
    }
    return true
  }

  private fun copyUriToSharedCache(context: Context, uri: Uri, mime: String): File {
    val shareDir = File(context.cacheDir, "shared_inputs").apply {
      if (!exists()) mkdirs()
      // Keep cache tidy (delete files older than 24h)
      listFiles()?.forEach { f ->
        if (System.currentTimeMillis() - f.lastModified() > 24L * 3600L * 1000L) {
          f.delete()
        }
      }
    }
    return copyUriTo(shareDir, context, uri, mime)
  }

  private fun copyUriTo(dir: File, context: Context, uri: Uri, mime: String): File {
    val ext = when {
      mime.contains("gif") -> "gif"
      mime.contains("webp") -> "webp"
      mime.startsWith("video/") -> "mp4"
      mime.contains("png") -> "png"
      else -> "jpg"
    }
    val outFile = File(dir, "in_${System.nanoTime()}.$ext")
    return context.contentResolver.openInputStream(uri)?.use { input ->
      SharedMediaFailure.copyAtomically(input, outFile)
    } ?: throw IllegalArgumentException("Geteilte Datei nicht lesbar.")
  }
}
