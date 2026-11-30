package com.frieb.wasticker

import android.Manifest
import android.app.Activity
import android.app.StatusBarManager
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.graphics.drawable.Icon
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.provider.Settings
import androidx.core.content.ContextCompat
import androidx.exifinterface.media.ExifInterface
import com.bumptech.glide.gifdecoder.GifHeaderParser
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.modules.core.PermissionAwareActivity
import com.facebook.react.modules.core.PermissionListener
import java.io.File
import java.nio.ByteBuffer
import java.util.concurrent.Executors

object WaStickerShareHolder {
  @Volatile
  var pendingMedia: Map<String, Any>? = null

  @Volatile
  var activeModule: WaStickerModule? = null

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
    val outFile = File(shareDir, "in_${System.currentTimeMillis()}.$ext")
    context.contentResolver.openInputStream(uri)?.use { input ->
      outFile.outputStream().use { output ->
        input.copyTo(output)
      }
    } ?: throw IllegalArgumentException("Geteilte Datei nicht lesbar.")
    return outFile
  }
}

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

  private fun queryDisplayName(context: Context, uri: Uri): String? {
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

object WhatsAppWhitelistCheck {
  private const val CONSUMER_WA = "com.whatsapp"
  private const val BUSINESS_WA = "com.whatsapp.w4b"
  private const val PROVIDER_SUFFIX = ".provider.sticker_whitelist_check"

  fun isWhitelisted(context: Context, packIdentifier: String): Boolean {
    return isWhitelistedInApp(context, packIdentifier, CONSUMER_WA) ||
      isWhitelistedInApp(context, packIdentifier, BUSINESS_WA)
  }

  private fun isWhitelistedInApp(
    context: Context,
    packIdentifier: String,
    waPackage: String
  ): Boolean {
    return try {
      val pm = context.packageManager
      val authority = waPackage + PROVIDER_SUFFIX
      val providerInfo = pm.resolveContentProvider(authority, PackageManager.GET_META_DATA)
        ?: return false
      val uri = Uri.Builder()
        .scheme("content")
        .authority(providerInfo.authority)
        .appendPath("is_whitelisted")
        .appendQueryParameter("authority", StickerContentProvider.AUTHORITY)
        .appendQueryParameter("identifier", packIdentifier)
        .build()
      context.contentResolver.query(uri, null, null, null, null)?.use { cursor ->
        if (cursor.moveToFirst()) {
          val idx = cursor.getColumnIndex("result")
          if (idx >= 0) return cursor.getInt(idx) == 1
        }
      }
      false
    } catch (_: Exception) {
      false
    }
  }
}

class WaStickerModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), ActivityEventListener {

  companion object {
    private const val REQ_PICK_MEDIA = 49101
    private const val REQ_ENABLE_PACK = 49102
    private const val REQ_PERMS = 49103
    private const val REQ_DELETE_MEDIA = 49104
    private const val REQ_NOTIF_PERM = 49105
  }

  private val worker = Executors.newCachedThreadPool()

  private var pickPromise: Promise? = null
  private var pendingActivationPackId: String? = null
  private var activatePromise: Promise? = null
  private var deleteMediaPromise: Promise? = null
  private var pendingDeleteUri: String? = null

  init {
    reactContext.addActivityEventListener(this)
    WaStickerShareHolder.activeModule = this
  }

  override fun invalidate() {
    if (WaStickerShareHolder.activeModule === this) {
      WaStickerShareHolder.activeModule = null
    }
    reactContext.removeActivityEventListener(this)
    super.invalidate()
  }

  override fun getName(): String = "WaStickerModule"

  fun emitSharedMedia(map: Map<String, Any>) {
    try {
      if (reactContext.hasActiveReactInstance()) {
        reactContext
          .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit("onSharedMedia", toWritableMap(map))
      }
    } catch (_: Exception) {}
  }

  fun emitWatcherStateChanged(running: Boolean) {
    try {
      if (reactContext.hasActiveReactInstance()) {
        reactContext
          .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit("onWatcherStateChanged", running)
      }
    } catch (_: Exception) {}
  }

  @ReactMethod
  fun addListener(eventName: String) {
    // Required for RN NativeEventEmitter
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Required for RN NativeEventEmitter
  }

  @ReactMethod
  fun getInitialSharedMedia(promise: Promise) {
    val pending = WaStickerShareHolder.pendingMedia
    if (pending == null) {
      promise.resolve(null)
    } else {
      promise.resolve(toWritableMap(pending))
    }
  }

  @ReactMethod
  fun clearSharedMedia(promise: Promise) {
    WaStickerShareHolder.pendingMedia = null
    promise.resolve(true)
  }

  @ReactMethod
  fun requestMediaPermissions(promise: Promise) {
    val perms = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      arrayOf(
        Manifest.permission.READ_MEDIA_IMAGES,
        Manifest.permission.READ_MEDIA_VIDEO
      )
    } else {
      arrayOf(Manifest.permission.READ_EXTERNAL_STORAGE)
    }

    val alreadyGranted = perms.any {
      ContextCompat.checkSelfPermission(reactContext, it) == PackageManager.PERMISSION_GRANTED
    } || (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE &&
      ContextCompat.checkSelfPermission(
        reactContext,
        Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED
      ) == PackageManager.PERMISSION_GRANTED)

    if (alreadyGranted) {
      promise.resolve(true)
      return
    }

    val act = reactContext.currentActivity as? PermissionAwareActivity
    if (act == null) {
      promise.resolve(false)
      return
    }

    act.requestPermissions(
      perms,
      REQ_PERMS,
      PermissionListener { requestCode, _, grantResults ->
        if (requestCode == REQ_PERMS) {
          val ok = grantResults.any { it == PackageManager.PERMISSION_GRANTED }
          promise.resolve(ok)
          true
        } else {
          false
        }
      }
    )
  }

  @ReactMethod
  fun getLatestGalleryMedia(promise: Promise) {
    worker.execute {
      try {
        val resolver = reactContext.contentResolver
        val collection = MediaStore.Files.getContentUri("external")
        val projection = arrayOf(
          MediaStore.Files.FileColumns._ID,
          MediaStore.Files.FileColumns.MEDIA_TYPE,
          MediaStore.Files.FileColumns.MIME_TYPE,
          MediaStore.Files.FileColumns.DATE_ADDED
        )
        val selection =
          "${MediaStore.Files.FileColumns.MEDIA_TYPE}=? OR ${MediaStore.Files.FileColumns.MEDIA_TYPE}=?"
        val selectionArgs = arrayOf(
          MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE.toString(),
          MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO.toString()
        )
        val sortOrder = "${MediaStore.Files.FileColumns.DATE_ADDED} DESC"

        var latestUri: Uri? = null
        var latestMime: String? = null

        resolver.query(collection, projection, selection, selectionArgs, sortOrder)?.use { cursor ->
          if (cursor.moveToFirst()) {
            val id = cursor.getLong(0)
            val mediaType = cursor.getInt(1)
            latestMime = cursor.getString(2)
            latestUri = if (mediaType == MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO) {
              ContentUris.withAppendedId(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, id)
            } else {
              ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id)
            }
          }
        }

        val targetUri = latestUri
        if (targetUri == null) {
          promise.resolve(null)
        } else {
          val info = MediaInspector.inspect(reactContext, targetUri, mimeOverride = latestMime)
          promise.resolve(toWritableMap(info))
        }
      } catch (_: Exception) {
        promise.resolve(null)
      }
    }
  }

  @ReactMethod
  fun pickMedia(promise: Promise) {
    val act = reactContext.currentActivity
    if (act == null) {
      promise.reject("NO_ACTIVITY", "Kein aktives App-Fenster verfügbar.")
      return
    }
    pickPromise = promise
    try {
      val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
        type = "*/*"
        putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("image/*", "video/*"))
        addCategory(Intent.CATEGORY_OPENABLE)
      }
      act.startActivityForResult(Intent.createChooser(intent, "Bild, GIF oder Video wählen"), REQ_PICK_MEDIA)
    } catch (e: Exception) {
      pickPromise = null
      promise.reject("PICK_ERR", e.message, e)
    }
  }

  @ReactMethod
  fun inspectMedia(uriString: String, promise: Promise) {
    worker.execute {
      try {
        val info = MediaInspector.inspect(reactContext, Uri.parse(uriString))
        promise.resolve(toWritableMap(info))
      } catch (e: Exception) {
        promise.reject("INSPECT_ERR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun createAndAddSticker(options: ReadableMap, promise: Promise) {
    worker.execute {
      try {
        val uri = Uri.parse(options.getString("uri") ?: throw IllegalArgumentException("URI fehlt"))
        val kind = options.getString("kind") ?: "static"
        val spec = WebpStickerEngine.CropStyleSpec(
          cropX = options.getDouble("cropX").toFloat(),
          cropY = options.getDouble("cropY").toFloat(),
          cropWidth = options.getDouble("cropWidth").toFloat(),
          cropHeight = options.getDouble("cropHeight").toFloat(),
          cornerRadiusRatio = options.getDouble("cornerRadiusRatio").toFloat(),
          borderStyle = options.getString("borderStyle") ?: "none",
          borderWidthPx = options.getInt("borderWidthPx")
        )
        val trimStartMs = if (options.hasKey("trimStartMs")) options.getDouble("trimStartMs").toLong() else 0L
        val trimEndMs = if (options.hasKey("trimEndMs")) options.getDouble("trimEndMs").toLong() else 5000L
        val speedMultiplier = if (options.hasKey("speedMultiplier")) options.getDouble("speedMultiplier").toFloat() else 1.0f
        val topText = if (options.hasKey("topText") && !options.isNull("topText")) options.getString("topText") ?: "" else ""
        val bottomText = if (options.hasKey("bottomText") && !options.isNull("bottomText")) options.getString("bottomText") ?: "" else ""
        val textSizeScale = if (options.hasKey("textSizeScale")) options.getDouble("textSizeScale").toFloat() else 1.0f
        val targetPackId = if (options.hasKey("targetPackIdentifier") && !options.isNull("targetPackIdentifier")) {
          options.getString("targetPackIdentifier")
        } else null

        val specWithText = spec.copy(
          topText = topText,
          bottomText = bottomText,
          textSizeScale = textSizeScale
        )

        val emojis = mutableListOf<String>()
        val emArr: ReadableArray? = options.getArray("emojis")
        if (emArr != null) {
          for (i in 0 until emArr.size()) {
            emArr.getString(i)?.let { emojis.add(it) }
          }
        }

        val encoded = if (kind == "gif" || kind == "video") {
          WebpStickerEngine.createAnimatedSticker(
            context = reactContext,
            uri = uri,
            kind = kind,
            spec = specWithText,
            trimStartMs = trimStartMs,
            trimEndMs = trimEndMs,
            speedMultiplier = speedMultiplier
          )
        } else {
          WebpStickerEngine.createStaticSticker(
            context = reactContext,
            uri = uri,
            spec = specWithText
          )
        }

        val outcome = try {
          StickerPackStore.addEncodedSticker(
            context = reactContext,
            stickerBytes = encoded.bytes,
            preview512 = encoded.previewBitmap,
            animated = encoded.animated,
            emojis = emojis,
            preferredPackId = targetPackId
          )
        } finally {
          if (!encoded.previewBitmap.isRecycled) encoded.previewBitmap.recycle()
        }

        val whitelistedNow = WhatsAppWhitelistCheck.isWhitelisted(reactContext, outcome.pack.identifier)
        val needsActivation = !whitelistedNow
        var promptLaunched = false
        if (needsActivation) {
          promptLaunched = launchWhatsAppEnablePack(outcome.pack.identifier, outcome.pack.name)
        }

        val res = Arguments.createMap().apply {
          putString("packIdentifier", outcome.pack.identifier)
          putString("packName", outcome.pack.name)
          putBoolean("animated", outcome.pack.animated)
          putString("stickerFileName", outcome.entry.fileName)
          putString("stickerUri", Uri.fromFile(outcome.stickerFile).toString())
          putInt("sizeBytes", outcome.entry.sizeBytes.toInt())
          putInt("frameCount", encoded.frameCount)
          putBoolean("needsWhatsAppActivation", needsActivation)
          putBoolean("whatsAppPromptLaunched", promptLaunched)
        }
        promise.resolve(res)
      } catch (e: Exception) {
        promise.reject("CREATE_STICKER_ERR", e.message ?: "Konvertierungsfehler", e)
      }
    }
  }

  @ReactMethod
  fun getPacks(promise: Promise) {
    worker.execute {
      try {
        val packs = StickerPackStore.loadPacks(reactContext)
        promise.resolve(serializePacks(packs))
      } catch (e: Exception) {
        promise.reject("GET_PACKS_ERR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun activatePackInWhatsApp(packIdentifier: String, promise: Promise) {
    val pack = StickerPackStore.getPackById(reactContext, packIdentifier)
    if (pack == null) {
      promise.reject("PACK_NOT_FOUND", "Sticker-Pack nicht gefunden.")
      return
    }
    activatePromise = promise
    val ok = launchWhatsAppEnablePack(pack.identifier, pack.name)
    if (!ok) {
      activatePromise = null
      promise.reject(
        "WHATSAPP_MISSING",
        "WhatsApp konnte nicht geöffnet werden. Bitte prüfe, ob WhatsApp installiert ist."
      )
    }
  }

  @ReactMethod
  fun createPack(name: String, animated: Boolean, promise: Promise) {
    worker.execute {
      try {
        StickerPackStore.createCustomPack(reactContext, name, animated)
        val packs = StickerPackStore.loadPacks(reactContext)
        promise.resolve(serializePacks(packs))
      } catch (e: Exception) {
        promise.reject("CREATE_PACK_ERR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun renamePack(packIdentifier: String, newName: String, promise: Promise) {
    worker.execute {
      try {
        val updated = StickerPackStore.renamePack(reactContext, packIdentifier, newName)
        promise.resolve(serializePacks(updated))
      } catch (e: Exception) {
        promise.reject("RENAME_PACK_ERR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun getGalleryMediaPage(
    filter: String,
    sortAsc: Boolean,
    limit: Int,
    offset: Int,
    promise: Promise
  ) {
    worker.execute {
      try {
        val resolver = reactContext.contentResolver
        val collection = MediaStore.Files.getContentUri("external")

        val cols = mutableListOf(
          MediaStore.Files.FileColumns._ID,
          MediaStore.Files.FileColumns.MEDIA_TYPE,
          MediaStore.Files.FileColumns.MIME_TYPE,
          MediaStore.Files.FileColumns.DATE_ADDED,
          MediaStore.Files.FileColumns.WIDTH,
          MediaStore.Files.FileColumns.HEIGHT,
          MediaStore.Files.FileColumns.DISPLAY_NAME
        )
        val hasRelativePath = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
        val hasIsFavorite = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
        val hasDuration = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
        if (hasRelativePath) cols.add(MediaStore.MediaColumns.RELATIVE_PATH)
        if (hasIsFavorite) cols.add(MediaStore.MediaColumns.IS_FAVORITE)
        if (hasDuration) cols.add(MediaStore.MediaColumns.DURATION)

        val whereParts = mutableListOf<String>()
        val args = mutableListOf<String>()

        when (filter) {
          "animated" -> {
            whereParts.add(
              "(${MediaStore.Files.FileColumns.MEDIA_TYPE}=? OR ${MediaStore.Files.FileColumns.MIME_TYPE}=?)"
            )
            args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO.toString())
            args.add("image/gif")
          }
          "screenshots" -> {
            whereParts.add(
              "(${MediaStore.Files.FileColumns.MEDIA_TYPE}=? OR ${MediaStore.Files.FileColumns.MEDIA_TYPE}=?)"
            )
            args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE.toString())
            args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO.toString())
            if (hasRelativePath) {
              whereParts.add(
                "(${MediaStore.MediaColumns.RELATIVE_PATH} LIKE ? OR ${MediaStore.Files.FileColumns.DISPLAY_NAME} LIKE ?)"
              )
              args.add("%Screenshot%")
              args.add("Screenshot%")
            } else {
              whereParts.add("${MediaStore.Files.FileColumns.DISPLAY_NAME} LIKE ?")
              args.add("Screenshot%")
            }
          }
          "favorites" -> {
            whereParts.add(
              "(${MediaStore.Files.FileColumns.MEDIA_TYPE}=? OR ${MediaStore.Files.FileColumns.MEDIA_TYPE}=?)"
            )
            args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE.toString())
            args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO.toString())
            if (hasIsFavorite) {
              whereParts.add("${MediaStore.MediaColumns.IS_FAVORITE}=1")
            }
          }
          else -> {
            whereParts.add(
              "(${MediaStore.Files.FileColumns.MEDIA_TYPE}=? OR ${MediaStore.Files.FileColumns.MEDIA_TYPE}=?)"
            )
            args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE.toString())
            args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO.toString())
          }
        }

        val selection = whereParts.joinToString(" AND ")
        val sortDir = if (sortAsc) "ASC" else "DESC"
        val sortOrder = "${MediaStore.Files.FileColumns.DATE_ADDED} $sortDir"

        val items = Arguments.createArray()
        var hasMore = false
        val safeLimit = limit.coerceIn(1, 120)
        val safeOffset = offset.coerceAtLeast(0)

        resolver.query(
          collection,
          cols.toTypedArray(),
          selection,
          args.toTypedArray(),
          sortOrder
        )?.use { cursor ->
          val idIdx = cursor.getColumnIndex(MediaStore.Files.FileColumns._ID)
          val typeIdx = cursor.getColumnIndex(MediaStore.Files.FileColumns.MEDIA_TYPE)
          val mimeIdx = cursor.getColumnIndex(MediaStore.Files.FileColumns.MIME_TYPE)
          val dateIdx = cursor.getColumnIndex(MediaStore.Files.FileColumns.DATE_ADDED)
          val wIdx = cursor.getColumnIndex(MediaStore.Files.FileColumns.WIDTH)
          val hIdx = cursor.getColumnIndex(MediaStore.Files.FileColumns.HEIGHT)
          val nameIdx = cursor.getColumnIndex(MediaStore.Files.FileColumns.DISPLAY_NAME)
          val favIdx = if (hasIsFavorite) cursor.getColumnIndex(MediaStore.MediaColumns.IS_FAVORITE) else -1
          val durIdx = if (hasDuration) cursor.getColumnIndex(MediaStore.MediaColumns.DURATION) else -1

          if (cursor.moveToPosition(safeOffset)) {
            var count = 0
            do {
              if (count >= safeLimit) {
                hasMore = true
                break
              }
              val id = cursor.getLong(idIdx)
              val mediaType = cursor.getInt(typeIdx)
              val mime = (cursor.getString(mimeIdx) ?: "").lowercase()
              val dateSec = cursor.getLong(dateIdx)
              val w = cursor.getInt(wIdx).coerceAtLeast(0)
              val h = cursor.getInt(hIdx).coerceAtLeast(0)
              val name = cursor.getString(nameIdx) ?: "media"
              val isFav = if (favIdx >= 0) cursor.getInt(favIdx) == 1 else false
              val dur = if (durIdx >= 0) cursor.getLong(durIdx) else 0L

              val isVideo = mediaType == MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO
              val contentUri = if (isVideo) {
                ContentUris.withAppendedId(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, id)
              } else {
                ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id)
              }
              val kind = when {
                isVideo -> "video"
                mime.contains("gif") -> "gif"
                else -> "static"
              }

              items.pushMap(
                Arguments.createMap().apply {
                  putString("id", "${mediaType}_$id")
                  putString("uri", contentUri.toString())
                  putString("kind", kind)
                  putInt("width", w)
                  putInt("height", h)
                  putDouble("durationMs", dur.toDouble())
                  putDouble("dateAddedSec", dateSec.toDouble())
                  putBoolean("isFavorite", isFav)
                  putString("mimeType", mime)
                  putString("displayName", name)
                }
              )
              count++
            } while (cursor.moveToNext())
          }
        }

        val result = Arguments.createMap().apply {
          putArray("items", items)
          putBoolean("hasMore", hasMore)
        }
        promise.resolve(result)
      } catch (e: Exception) {
        promise.reject("GALLERY_ERR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun detectSmartCrop(uriString: String, kind: String, promise: Promise) {
    worker.execute {
      try {
        val suggested = SmartCropDetector.detectForUri(reactContext, Uri.parse(uriString), kind)
        promise.resolve(
          Arguments.createMap().apply {
            putDouble("x", suggested.x.toDouble())
            putDouble("y", suggested.y.toDouble())
            putDouble("width", suggested.width.toDouble())
            putDouble("height", suggested.height.toDouble())
            putBoolean("detectedTikTokSheet", suggested.detectedTikTokSheet)
          }
        )
      } catch (e: Exception) {
        promise.resolve(
          Arguments.createMap().apply {
            putDouble("x", 0.0)
            putDouble("y", 0.0)
            putDouble("width", 1.0)
            putDouble("height", 1.0)
            putBoolean("detectedTikTokSheet", false)
          }
        )
      }
    }
  }

  @ReactMethod
  fun renderStickerPreview(options: ReadableMap, promise: Promise) {
    worker.execute {
      try {
        val uri = Uri.parse(options.getString("uri") ?: throw IllegalArgumentException("URI fehlt"))
        val kind = options.getString("kind") ?: "static"
        val spec = WebpStickerEngine.CropStyleSpec(
          cropX = options.getDouble("cropX").toFloat(),
          cropY = options.getDouble("cropY").toFloat(),
          cropWidth = options.getDouble("cropWidth").toFloat(),
          cropHeight = options.getDouble("cropHeight").toFloat(),
          cornerRadiusRatio = options.getDouble("cornerRadiusRatio").toFloat(),
          borderStyle = options.getString("borderStyle") ?: "none",
          borderWidthPx = options.getInt("borderWidthPx"),
          topText = if (options.hasKey("topText") && !options.isNull("topText")) options.getString("topText") ?: "" else "",
          bottomText = if (options.hasKey("bottomText") && !options.isNull("bottomText")) options.getString("bottomText") ?: "" else "",
          textSizeScale = if (options.hasKey("textSizeScale")) options.getDouble("textSizeScale").toFloat() else 1.0f
        )
        val trimStartMs = if (options.hasKey("trimStartMs")) options.getDouble("trimStartMs").toLong() else 0L
        val trimEndMs = if (options.hasKey("trimEndMs")) options.getDouble("trimEndMs").toLong() else 5000L
        val speedMultiplier = if (options.hasKey("speedMultiplier")) options.getDouble("speedMultiplier").toFloat() else 1.0f

        val rendered = WebpStickerEngine.renderPreviewResult(
          context = reactContext,
          uri = uri,
          kind = kind,
          spec = spec,
          trimStartMs = trimStartMs,
          trimEndMs = trimEndMs,
          speedMultiplier = speedMultiplier
        )
        val arr = Arguments.createArray()
        rendered.frameFiles.forEach { arr.pushString(Uri.fromFile(it).toString()) }
        val res = Arguments.createMap().apply {
          putArray("frames", arr)
          putInt("frameDurationMs", rendered.frameDurationMs)
        }
        promise.resolve(res)
      } catch (e: Exception) {
        promise.reject("PREVIEW_ERR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun getTimelineThumbnails(uriString: String, kind: String, count: Int, promise: Promise) {
    worker.execute {
      try {
        val files = WebpStickerEngine.extractTimelineThumbnails(
          context = reactContext,
          uri = Uri.parse(uriString),
          kind = kind,
          count = count
        )
        val arr = Arguments.createArray()
        files.forEach { arr.pushString(Uri.fromFile(it).toString()) }
        promise.resolve(arr)
      } catch (_: Exception) {
        promise.resolve(Arguments.createArray())
      }
    }
  }

  @ReactMethod
  fun getCapturedInbox(promise: Promise) {
    worker.execute {
      try {
        val list = OverlayPrefs.getInbox(reactContext)
        val arr = Arguments.createArray()
        for (item in list) {
          try {
            val uri = Uri.parse(item.uriString)
            if (uri.scheme == "file" && uri.path != null && !File(uri.path!!).exists()) {
              continue
            }
            if (uri.scheme == "content") {
              val exists = reactContext.contentResolver.query(uri, arrayOf(MediaStore.MediaColumns._ID), null, null, null)?.use {
                it.moveToFirst()
              } ?: false
              if (!exists) continue
            }
            val info = MediaInspector.inspect(reactContext, uri, mimeOverride = item.mimeType)
            arr.pushMap(toWritableMap(info))
          } catch (_: Exception) {
            // Skip deleted or unreadable items cleanly
          }
        }
        promise.resolve(arr)
      } catch (e: Exception) {
        promise.reject("INBOX_ERR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun removeCapturedItem(uriString: String, promise: Promise) {
    worker.execute {
      try {
        OverlayPrefs.removeFromInbox(reactContext, uriString)
        promise.resolve(true)
      } catch (e: Exception) {
        promise.reject("INBOX_DEL_ERR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun clearCapturedInbox(promise: Promise) {
    worker.execute {
      OverlayPrefs.clearInbox(reactContext)
      promise.resolve(true)
    }
  }

  @ReactMethod
  fun getOverlaySettings(promise: Promise) {
    promise.resolve(
      Arguments.createMap().apply {
        putBoolean("autoOpenEnabled", OverlayPrefs.isAutoOpenEnabled(reactContext))
      }
    )
  }

  @ReactMethod
  fun updateOverlaySettings(
    autoOpenEnabled: Boolean,
    promise: Promise
  ) {
    OverlayPrefs.setAutoOpenEnabled(reactContext, autoOpenEnabled)
    if (autoOpenEnabled && !Settings.canDrawOverlays(reactContext)) {
      try {
        val intent = Intent(
          Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
          Uri.parse("package:${reactContext.packageName}")
        ).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactContext.startActivity(intent)
      } catch (_: Exception) {}
    }
    promise.resolve(true)
  }

  @ReactMethod
  fun setPackTrayIcon(packIdentifier: String, fileName: String, promise: Promise) {
    worker.execute {
      try {
        val updated = StickerPackStore.setPackTrayIconFromSticker(reactContext, packIdentifier, fileName)
        promise.resolve(serializePacks(updated))
      } catch (e: Exception) {
        promise.reject("TRAY_ICON_ERR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun deletePack(packIdentifier: String, promise: Promise) {
    worker.execute {
      try {
        val updated = StickerPackStore.deletePack(reactContext, packIdentifier)
        promise.resolve(serializePacks(updated))
      } catch (e: Exception) {
        promise.reject("DELETE_PACK_ERR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun deleteSticker(packIdentifier: String, fileName: String, promise: Promise) {
    worker.execute {
      try {
        val updated = StickerPackStore.deleteSticker(reactContext, packIdentifier, fileName)
        promise.resolve(serializePacks(updated))
      } catch (e: Exception) {
        promise.reject("DEL_ERR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun requestAddQuickTile(promise: Promise) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
      promise.resolve("manual")
      return
    }
    try {
      val sbm = reactContext.getSystemService(StatusBarManager::class.java)
      if (sbm == null) {
        promise.resolve("manual")
        return
      }
      val component = ComponentName(reactContext, StickerQuickTileService::class.java)
      val icon = Icon.createWithResource(reactContext, R.drawable.ic_qs_sticker)
      sbm.requestAddTileService(
        component,
        "Sticker-Fang",
        icon,
        reactContext.mainExecutor
      ) { resultCode ->
        when (resultCode) {
          StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ADDED -> promise.resolve("added")
          StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ALREADY_ADDED -> promise.resolve("already_added")
          else -> promise.resolve("dismissed")
        }
      }
    } catch (e: Exception) {
      promise.reject("TILE_ERR", e.message, e)
    }
  }

  @ReactMethod
  fun isWatcherRunning(promise: Promise) {
    promise.resolve(StickerCaptureWatcherService.isRunning)
  }

  @ReactMethod
  fun setWatcherRunning(enabled: Boolean, promise: Promise) {
    try {
      if (!enabled) {
        StickerCaptureWatcherService.stop(reactContext)
        promise.resolve(false)
        return
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        val granted = ContextCompat.checkSelfPermission(
          reactContext,
          Manifest.permission.POST_NOTIFICATIONS
        ) == PackageManager.PERMISSION_GRANTED
        if (!granted) {
          val act = reactContext.currentActivity as? PermissionAwareActivity
          if (act != null) {
            act.requestPermissions(
              arrayOf(Manifest.permission.POST_NOTIFICATIONS),
              REQ_NOTIF_PERM,
              PermissionListener { requestCode, _, _ ->
                if (requestCode == REQ_NOTIF_PERM) {
                  StickerCaptureWatcherService.start(reactContext)
                  promise.resolve(true)
                  true
                } else {
                  false
                }
              }
            )
            return
          }
        }
      }
      StickerCaptureWatcherService.start(reactContext)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("WATCHER_ERR", e.message, e)
    }
  }

  @ReactMethod
  fun deleteGalleryMedia(uriString: String, promise: Promise) {
    val act = reactContext.currentActivity
    if (act == null) {
      promise.reject("NO_ACTIVITY", "Kein aktives App-Fenster verfügbar.")
      return
    }
    try {
      val uri = Uri.parse(uriString)
      if (uri.scheme != "content") {
        OverlayPrefs.removeFromInbox(reactContext, uriString)
        promise.resolve(true)
        return
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        val pi = MediaStore.createDeleteRequest(reactContext.contentResolver, listOf(uri))
        deleteMediaPromise = promise
        pendingDeleteUri = uriString
        act.startIntentSenderForResult(
          pi.intentSender,
          REQ_DELETE_MEDIA,
          null,
          0,
          0,
          0
        )
      } else {
        val deleted = reactContext.contentResolver.delete(uri, null, null) > 0
        if (deleted) {
          OverlayPrefs.removeFromInbox(reactContext, uriString)
        }
        promise.resolve(deleted)
      }
    } catch (e: Exception) {
      deleteMediaPromise = null
      pendingDeleteUri = null
      promise.reject("DELETE_MEDIA_ERR", e.message, e)
    }
  }

  @ReactMethod
  fun openWhatsApp(promise: Promise) {
    val pm = reactContext.packageManager
    val launch = pm.getLaunchIntentForPackage("com.whatsapp")
      ?: pm.getLaunchIntentForPackage("com.whatsapp.w4b")
    if (launch != null) {
      launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      reactContext.startActivity(launch)
      promise.resolve(true)
    } else {
      promise.resolve(false)
    }
  }

  private fun launchWhatsAppEnablePack(packId: String, packName: String): Boolean {
    val act = reactContext.currentActivity ?: return false
    val intent = Intent("com.whatsapp.intent.action.ENABLE_STICKER_PACK").apply {
      putExtra("sticker_pack_id", packId)
      putExtra("sticker_pack_authority", StickerContentProvider.AUTHORITY)
      putExtra("sticker_pack_name", packName)
    }
    return try {
      pendingActivationPackId = packId
      act.startActivityForResult(intent, REQ_ENABLE_PACK)
      true
    } catch (_: ActivityNotFoundException) {
      pendingActivationPackId = null
      false
    }
  }

  override fun onActivityResult(
    activity: Activity,
    requestCode: Int,
    resultCode: Int,
    data: Intent?
  ) {
    if (requestCode == REQ_PICK_MEDIA) {
      val prom = pickPromise ?: return
      pickPromise = null
      val pickedUri = data?.data
      if (resultCode != Activity.RESULT_OK || pickedUri == null) {
        prom.resolve(null)
        return
      }
      worker.execute {
        try {
          val info = MediaInspector.inspect(reactContext, pickedUri)
          prom.resolve(toWritableMap(info))
        } catch (e: Exception) {
          prom.reject("PICK_INSPECT_ERR", e.message, e)
        }
      }
    } else if (requestCode == REQ_ENABLE_PACK) {
      val packId = pendingActivationPackId
      pendingActivationPackId = null
      val prom = activatePromise
      activatePromise = null
      if (resultCode == Activity.RESULT_OK && packId != null) {
        StickerPackStore.markPackAddedToWhatsApp(reactContext, packId)
        prom?.resolve(true)
      } else {
        val validationError = data?.getStringExtra("validation_error")
        if (validationError != null && prom != null) {
          prom.reject("WA_VALIDATION_ERR", validationError)
        } else {
          prom?.resolve(false)
        }
      }
    } else if (requestCode == REQ_DELETE_MEDIA) {
      val prom = deleteMediaPromise ?: return
      val uriStr = pendingDeleteUri
      deleteMediaPromise = null
      pendingDeleteUri = null
      val deleted = resultCode == Activity.RESULT_OK
      if (deleted && uriStr != null) {
        OverlayPrefs.removeFromInbox(reactContext, uriStr)
      }
      prom.resolve(deleted)
    }
  }

  override fun onNewIntent(intent: Intent) {
    WaStickerShareHolder.handleIncomingIntent(reactContext, intent)
  }

  private fun serializePacks(packs: List<StickerPackStore.PackRecord>) =
    Arguments.createArray().apply {
      for (p in packs) {
        val dir = StickerPackStore.packDir(reactContext, p.identifier)
        val stArr = Arguments.createArray()
        for (s in p.stickers) {
          val emArr = Arguments.createArray()
          s.emojis.forEach { emArr.pushString(it) }
          val stMap = Arguments.createMap().apply {
            putString("fileName", s.fileName)
            putString("fileUri", Uri.fromFile(File(dir, s.fileName)).toString())
            putArray("emojis", emArr)
            putBoolean("isPlaceholder", s.isPlaceholder)
            putInt("sizeBytes", s.sizeBytes.toInt())
            putDouble("createdAt", s.createdAt.toDouble())
          }
          stArr.pushMap(stMap)
        }
        val liveWhitelisted = WhatsAppWhitelistCheck.isWhitelisted(reactContext, p.identifier)
        val packMap = Arguments.createMap().apply {
          putString("identifier", p.identifier)
          putString("name", p.name)
          putBoolean("animated", p.animated)
          putString("imageDataVersion", p.imageDataVersion.toString())
          putBoolean("addedToWhatsApp", liveWhitelisted)
          putInt("realStickerCount", p.stickers.count { !it.isPlaceholder })
          putInt("totalStickerCount", p.stickers.size)
          putArray("stickers", stArr)
        }
        pushMap(packMap)
      }
    }

  private fun toWritableMap(src: Map<String, Any>): WritableMap {
    val map = Arguments.createMap()
    for ((k, v) in src) {
      when (v) {
        is String -> map.putString(k, v)
        is Boolean -> map.putBoolean(k, v)
        is Int -> map.putInt(k, v)
        is Long -> map.putDouble(k, v.toDouble())
        is Double -> map.putDouble(k, v)
        is Float -> map.putDouble(k, v.toDouble())
        else -> map.putString(k, v.toString())
      }
    }
    return map
  }
}
