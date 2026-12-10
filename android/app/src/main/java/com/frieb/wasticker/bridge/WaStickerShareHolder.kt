package com.frieb.wasticker.bridge

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import com.frieb.wasticker.StickerCaptureWatcherService
import com.frieb.wasticker.StickerWidgets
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

  private val ioExecutor = Executors.newSingleThreadExecutor()

  fun deliverCapturedUri(context: Context, uri: Uri, mimeType: String) {
    val appCtx = context.applicationContext
    ioExecutor.execute {
      try {
        val info = MediaInspector.inspect(appCtx, uri, mimeOverride = mimeType, fromShare = true)
        pendingMedia = info
        activeModule?.emitSharedMedia(info)
      } catch (_: Exception) {}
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
        val info = MediaInspector.inspect(appCtx, targetUri, mimeOverride = mime, fromShare = true)
        pendingMedia = info
        activeModule?.emitSharedMedia(info)
      } catch (_: Exception) {}
    }
  }

  /**
   * Several images or videos shared at once: the first opens in the editor, the
   * others wait in the Sticker-Magnet inbox ("Aufnahmen").
   */
  /**
   * Copies [uris] into the app cache and puts them in the Sticker-Magnet inbox, oldest first,
   * so the inbox (newest on top) keeps their order. Runs on the calling thread.
   */
  fun queueInInbox(context: Context, uris: List<Uri>, fallbackMime: String) {
    val appCtx = context.applicationContext
    val resolver = appCtx.contentResolver
    for (uri in uris.asReversed()) {
      try {
        val itemMime = resolver.getType(uri) ?: fallbackMime
        if (!NewStickerSources.isEditableMime(itemMime)) continue
        val file = copyUriToSharedCache(appCtx, uri, itemMime)
        OverlayPrefs.addToInbox(appCtx, Uri.fromFile(file).toString(), itemMime)
      } catch (_: Exception) {}
    }
  }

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
      queueInInbox(appCtx, shared.drop(1), mime)
      try {
        val first = shared.first()
        val firstMime = resolver.getType(first) ?: mime
        val file = copyUriToSharedCache(appCtx, first, firstMime)
        val info = MediaInspector.inspect(appCtx, Uri.fromFile(file), mimeOverride = firstMime, fromShare = true)
        pendingMedia = info
        activeModule?.emitSharedMedia(info)
      } catch (_: Exception) {}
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
    val ext = when {
      mime.contains("gif") -> "gif"
      mime.contains("webp") -> "webp"
      mime.startsWith("video/") -> "mp4"
      mime.contains("png") -> "png"
      else -> "jpg"
    }
    val outFile = File(shareDir, "in_${System.nanoTime()}.$ext")
    context.contentResolver.openInputStream(uri)?.use { input ->
      outFile.outputStream().use { output ->
        input.copyTo(output)
      }
    } ?: throw IllegalArgumentException("Geteilte Datei nicht lesbar.")
    return outFile
  }
}
