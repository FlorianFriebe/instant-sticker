package com.frieb.wasticker

import android.Manifest
import android.app.Activity
import android.app.StatusBarManager
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.ContentUris
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.provider.Settings
import android.util.Base64
import androidx.core.content.ContextCompat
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
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.concurrent.Executors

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

  private fun ReadableMap.optString(key: String): String? =
    if (hasKey(key) && !isNull(key)) getString(key) else null

  private fun ReadableMap.optBool(key: String, fallback: Boolean): Boolean =
    if (hasKey(key) && !isNull(key)) getBoolean(key) else fallback

  /** Meme texts and custom border colour; missing keys keep the classic defaults. */
  private fun WebpStickerEngine.CropStyleSpec.withStyleOptions(options: ReadableMap): WebpStickerEngine.CropStyleSpec {
    StickerFonts.init(reactContext)
    return copy(
      borderColor = StickerColors.parseHex(options.optString("borderColor"), borderColor),
      texts = options.memeTexts(),
      cutout = options.optBool("cutout", false),
      subjectOutline = options.optBool("subjectOutline", false)
    )
  }

  /** Text look from the flat keys `textFont`, `textColor`, `outlineColor`, `outlinePx`, `textBold` … */
  private fun ReadableMap.memeTextStyle(): MemeTextStyle {
    val defaults = MemeTextStyle()
    return MemeTextStyle(
      font = MemeTextStyle.normalizeFont(optString("textFont")),
      color = StickerColors.parseHex(optString("textColor"), defaults.color),
      outlineColor = StickerColors.parseHex(optString("outlineColor"), defaults.outlineColor),
      outlinePx = MemeTextStyle.normalizeOutlinePx(optFloat("outlinePx", defaults.outlinePx)),
      bold = optBool("textBold", defaults.bold),
      italic = optBool("textItalic", defaults.italic),
      underline = optBool("textUnderline", defaults.underline),
      strike = optBool("textStrike", defaults.strike),
      caps = optBool("textCaps", defaults.caps)
    )
  }

  private fun ReadableMap.optFloat(key: String, fallback: Float): Float =
    if (hasKey(key) && !isNull(key)) getDouble(key).toFloat() else fallback

  /** One meme text: `text`, box `x`, `y`, `w`, `h`, optional `stretchW`/`stretchH`, rotation `r` (degrees) and the style keys. */
  private fun ReadableMap.memeTextItem(): MemeTextItem = MemeTextItem(
    text = optString("text") ?: "",
    style = memeTextStyle(),
    box = MemeTextBox(
      x = optFloat("x", 0.5f),
      y = optFloat("y", 0.5f),
      w = optFloat("w", 0.8f),
      h = optFloat("h", 0.2f)
    ),
    stretch = if (hasKey("stretchW") && !isNull("stretchW") && hasKey("stretchH") && !isNull("stretchH")) {
      TextStretch(optFloat("stretchW", 1f), optFloat("stretchH", 1f))
    } else null,
    rotation = optFloat("r", 0f)
  )

  /** The `memeTexts` array; texts without visible characters are left out. */
  private fun ReadableMap.memeTexts(): List<MemeTextItem> {
    if (!hasKey("memeTexts") || isNull("memeTexts")) return emptyList()
    val arr = getArray("memeTexts") ?: return emptyList()
    return (0 until arr.size())
      .mapNotNull { arr.getMap(it)?.memeTextItem() }
      .filter { it.text.isNotBlank() }
  }

  /**
   * One meme text for the editor preview, drawn exactly like the export: a PNG (`image`, data URI)
   * of the box plus `padRatio` on every side, the text size `fontRatio` and the wrapped `lines`.
   * Ratios are relative to the image width. `aspect` is the width/height of the cropped image,
   * `pixelWidth` the width of the crop on screen in px (for a sharp image).
   */
  @ReactMethod
  fun layoutMemeText(options: ReadableMap, promise: Promise) {
    worker.execute {
      try {
        StickerFonts.init(reactContext)
        val item = options.memeTextItem()
        val aspect = options.optFloat("aspect", 1f).coerceIn(0.05f, 20f)
        val pixelWidth = options.optFloat("pixelWidth", 512f)
        // Screen resolution, but the longer side at most 1400 px so the bitmap stays small.
        var rectW = pixelWidth.coerceIn(256f, 1400f)
        if (rectW / aspect > 1400f) rectW = 1400f * aspect
        val rectH = rectW / aspect
        val rendered = WebpStickerEngine.renderMemeTextImage(item, rectW, rectH)
        val png = ByteArrayOutputStream()
        rendered.bitmap.compress(Bitmap.CompressFormat.PNG, 100, png)
        rendered.bitmap.recycle()
        val lines = Arguments.createArray()
        rendered.fit.lines.forEach { lines.pushString(it) }
        val result = Arguments.createMap()
        result.putDouble("fontRatio", (rendered.fit.size / rectW).toDouble())
        result.putDouble("padRatio", (rendered.pad / rectW).toDouble())
        result.putArray("lines", lines)
        result.putString(
          "image",
          "data:image/png;base64," + Base64.encodeToString(png.toByteArray(), Base64.NO_WRAP)
        )
        promise.resolve(result)
      } catch (e: Exception) {
        promise.reject("LAYOUT_TEXT_FAILED", e.message, e)
      }
    }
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

  fun emitOpenTab(tab: String) {
    try {
      if (reactContext.hasActiveReactInstance()) {
        reactContext
          .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit("onOpenTab", tab)
      }
    } catch (_: Exception) {}
  }

  fun emitIncomingPack() {
    try {
      if (reactContext.hasActiveReactInstance()) {
        reactContext
          .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit("onIncomingPack", null)
      }
    } catch (_: Exception) {}
  }

  /** Export progress for the ring in "Sticker wird erstellt", at most every 2 %. */
  private fun throttledProgress(): ExportProgress {
    var lastPercent = -1
    return ExportProgress { fraction, phase, done, total ->
      val percent = (fraction * 100).toInt()
      if (percent - lastPercent >= 2 || phase == "read") {
        lastPercent = percent
        emitExportProgress(fraction, phase, done, total)
      }
    }
  }

  private fun emitExportProgress(fraction: Float, phase: String, done: Int, total: Int) {
    try {
      if (reactContext.hasActiveReactInstance()) {
        reactContext
          .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit("onExportProgress", Arguments.createMap().apply {
            putDouble("fraction", fraction.toDouble())
            putString("phase", phase)
            putInt("done", done)
            putInt("total", total)
          })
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
        val playback = options.optString("playback")
        val targetPackId = if (options.hasKey("targetPackIdentifier") && !options.isNull("targetPackIdentifier")) {
          options.getString("targetPackIdentifier")
        } else null

        val specWithText = spec.withStyleOptions(options)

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
            speedMultiplier = speedMultiplier,
            playback = playback,
            onProgress = throttledProgress()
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
            preferredPackId = targetPackId,
            replaceFileName = if (options.hasKey("replaceFileName") && !options.isNull("replaceFileName")) {
              options.getString("replaceFileName")
            } else null
          )
        } finally {
          if (!encoded.previewBitmap.isRecycled) encoded.previewBitmap.recycle()
        }

        // WhatsApp is not asked here: the preview first shows the sticker,
        // then "In WhatsApp hinzufügen" calls activatePackInWhatsApp.
        val needsActivation = !WhatsAppWhitelistCheck.isWhitelisted(reactContext, outcome.pack.identifier)
        val promptLaunched = false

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
      } catch (e: StickerTooLargeException) {
        promise.reject(
          "STICKER_TOO_LARGE",
          e.message,
          e,
          Arguments.createMap().apply {
            putInt("sizeKb", e.sizeBytes / 1024)
            putInt("limitKb", 500)
          }
        )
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
        val result = GalleryMediaQuery.queryPage(reactContext, filter, sortAsc, limit, offset)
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

  /** "Freistellen": writes a PNG of the subject with transparent background. */
  @ReactMethod
  fun segmentSubject(uriString: String, promise: Promise) {
    worker.execute {
      try {
        val res = SubjectCutout.create(reactContext, Uri.parse(uriString))
        promise.resolve(
          Arguments.createMap().apply {
            putString("cutoutUri", Uri.fromFile(res.file).toString())
            putInt("width", res.width)
            putInt("height", res.height)
            res.bounds?.let {
              putDouble("subjectX", it.x.toDouble())
              putDouble("subjectY", it.y.toDouble())
              putDouble("subjectWidth", it.width.toDouble())
              putDouble("subjectHeight", it.height.toDouble())
            }
          }
        )
      } catch (e: SubjectCutout.CutoutException) {
        promise.reject(e.code, e.message, e)
      } catch (e: Exception) {
        promise.reject("CUTOUT_ERR", e.message, e)
      }
    }
  }

  /** Empty (fully transparent) cut-out for painting the subject in by hand ("Selbst"). */
  @ReactMethod
  fun createBlankCutout(uriString: String, promise: Promise) {
    worker.execute {
      try {
        val res = SubjectCutout.blank(reactContext, Uri.parse(uriString))
        promise.resolve(
          Arguments.createMap().apply {
            putString("cutoutUri", Uri.fromFile(res.file).toString())
            putInt("width", res.width)
            putInt("height", res.height)
          }
        )
      } catch (e: SubjectCutout.CutoutException) {
        promise.reject(e.code, e.message, e)
      } catch (e: Exception) {
        promise.reject("CUTOUT_ERR", e.message, e)
      }
    }
  }

  /** Brush corrections on a cut-out; returns a new PNG each time. */
  @ReactMethod
  fun refineCutout(options: ReadableMap, promise: Promise) {
    worker.execute {
      try {
        val sourceUri = Uri.parse(options.getString("sourceUri") ?: throw IllegalArgumentException("URI fehlt"))
        val basePath = Uri.parse(options.getString("baseCutoutUri") ?: throw IllegalArgumentException("Freistellung fehlt")).path
          ?: throw IllegalArgumentException("Freistellung fehlt")
        val strokes = mutableListOf<CutoutGeometry.BrushStroke>()
        options.getArray("strokes")?.let { arr ->
          for (i in 0 until arr.size()) {
            val m = arr.getMap(i) ?: continue
            val pts = m.getArray("points") ?: continue
            strokes.add(
              CutoutGeometry.BrushStroke(
                erase = m.getBoolean("erase"),
                radius = m.getDouble("radius").toFloat(),
                points = FloatArray(pts.size()) { j -> pts.getDouble(j).toFloat() }
              )
            )
          }
        }
        val file = SubjectCutout.refine(reactContext, sourceUri, File(basePath), strokes)
        promise.resolve(Arguments.createMap().apply { putString("cutoutUri", Uri.fromFile(file).toString()) })
      } catch (e: SubjectCutout.CutoutException) {
        promise.reject(e.code, e.message, e)
      } catch (e: Exception) {
        promise.reject("CUTOUT_ERR", e.message, e)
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
          borderWidthPx = options.getInt("borderWidthPx")
        ).withStyleOptions(options)
        val trimStartMs = if (options.hasKey("trimStartMs")) options.getDouble("trimStartMs").toLong() else 0L
        val trimEndMs = if (options.hasKey("trimEndMs")) options.getDouble("trimEndMs").toLong() else 5000L
        val speedMultiplier = if (options.hasKey("speedMultiplier")) options.getDouble("speedMultiplier").toFloat() else 1.0f
        val playback = options.optString("playback")

        val rendered = WebpStickerEngine.renderPreviewResult(
          context = reactContext,
          uri = uri,
          kind = kind,
          spec = spec,
          trimStartMs = trimStartMs,
          trimEndMs = trimEndMs,
          speedMultiplier = speedMultiplier,
          playback = playback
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
  fun getAppearanceMode(promise: Promise) {
    promise.resolve(OverlayPrefs.getAppearanceMode(reactContext))
  }

  @ReactMethod
  fun isOnboardingDone(promise: Promise) {
    promise.resolve(OverlayPrefs.isOnboardingDone(reactContext))
  }

  @ReactMethod
  fun setOnboardingDone(done: Boolean, promise: Promise) {
    OverlayPrefs.setOnboardingDone(reactContext, done)
    promise.resolve(true)
  }

  @ReactMethod
  fun setAppearanceMode(mode: String, promise: Promise) {
    OverlayPrefs.setAppearanceMode(reactContext, mode)
    promise.resolve(true)
  }

  @ReactMethod
  fun isHapticsEnabled(promise: Promise) {
    promise.resolve(OverlayPrefs.isHapticsEnabled(reactContext))
  }

  @ReactMethod
  fun setHapticsEnabled(enabled: Boolean, promise: Promise) {
    OverlayPrefs.setHapticsEnabled(reactContext, enabled)
    promise.resolve(true)
  }

  private val haptics by lazy { StickerHaptics(reactContext) }

  /** Fire-and-forget haptic (see HapticSpecs); the JS side checks the "Vibration" switch. */
  @ReactMethod
  fun haptic(kind: String) {
    haptics.play(kind)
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
  fun setStickerEmojis(packIdentifier: String, fileName: String, emojis: ReadableArray, promise: Promise) {
    worker.execute {
      try {
        val updated = StickerPackStore.setStickerEmojis(reactContext, packIdentifier, fileName, stringList(emojis))
        promise.resolve(serializePacks(updated))
      } catch (e: Exception) {
        promise.reject("EMOJI_ERR", e.message, e)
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

  /** True when WhatsApp or WhatsApp Business is installed. */
  @ReactMethod
  fun isWhatsAppInstalled(promise: Promise) {
    val pm = reactContext.packageManager
    promise.resolve(
      pm.getLaunchIntentForPackage("com.whatsapp") != null ||
        pm.getLaunchIntentForPackage("com.whatsapp.w4b") != null
    )
  }

  /** Exports the stickers in [format] and opens [target] (or the system chooser). */
  @ReactMethod
  fun shareStickers(packIdentifier: String, fileNames: ReadableArray, format: String, target: String, promise: Promise) {
    worker.execute {
      try {
        val fmt = StickerShare.Format.from(format)
        val files = StickerShare.exportAll(reactContext, packIdentifier, stringList(fileNames), fmt)
        startShareIntent(StickerShare.share(reactContext, files, fmt, target))
        promise.resolve(true)
      } catch (e: Exception) {
        promise.reject("SHARE_ERR", e.message, e)
      }
    }
  }

  /** Saves the stickers in [format] to Pictures/Instant-Sticker; resolves the number saved. */
  @ReactMethod
  fun saveStickersToGallery(packIdentifier: String, fileNames: ReadableArray, format: String, promise: Promise) {
    worker.execute {
      try {
        val fmt = StickerShare.Format.from(format)
        val files = StickerShare.exportAll(reactContext, packIdentifier, stringList(fileNames), fmt)
        files.forEach { StickerShare.saveToGallery(reactContext, it, fmt) }
        promise.resolve(files.size)
      } catch (e: Exception) {
        promise.reject("GALLERY_SAVE_ERR", e.message, e)
      }
    }
  }

  private fun stringList(arr: ReadableArray): List<String> =
    (0 until arr.size()).mapNotNull { arr.getString(it) }

  @ReactMethod
  fun copyStickerToPack(packIdentifier: String, fileName: String, targetPackIdentifier: String, promise: Promise) {
    worker.execute {
      try {
        StickerShare.copyToPack(reactContext, packIdentifier, fileName, targetPackIdentifier)
        promise.resolve(serializePacks(StickerPackStore.loadPacks(reactContext)))
      } catch (e: Exception) {
        promise.reject("COPY_ERR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun sharePack(packIdentifier: String, mode: String, withExtras: Boolean, target: String, promise: Promise) {
    worker.execute {
      try {
        val intent = PackShare.share(reactContext, packIdentifier, PackShare.Mode.from(mode), withExtras, target)
        startShareIntent(intent)
        promise.resolve(true)
      } catch (e: Exception) {
        promise.reject("SHARE_PACK_ERR", e.message, e)
      }
    }
  }

  /**
   * Starts a share intent from the visible Activity on the UI thread (the
   * system chooser did not open reliably from the app context on a worker
   * thread). Falls back to the app context when no Activity is attached.
   */
  private fun startShareIntent(intent: Intent) {
    val act = reactContext.currentActivity
    if (act == null) {
      reactContext.startActivity(intent)
      return
    }
    intent.removeFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    val failure = arrayOfNulls<Exception>(1)
    val done = java.util.concurrent.CountDownLatch(1)
    act.runOnUiThread {
      try {
        act.startActivity(intent)
      } catch (e: Exception) {
        failure[0] = e
      } finally {
        done.countDown()
      }
    }
    done.await(5, java.util.concurrent.TimeUnit.SECONDS)
    failure[0]?.let {
      throw if (it is ActivityNotFoundException) IllegalStateException("Keine App zum Teilen gefunden.") else it
    }
  }

  /** The staged received pack, `{ error }` if the last file was invalid, or null. */
  @ReactMethod
  fun getIncomingPack(promise: Promise) {
    val staged = IncomingPack.staged
    val error = IncomingPack.lastError
    when {
      staged != null -> promise.resolve(Arguments.createMap().apply {
        putString("name", staged.manifest.name)
        putBoolean("animated", staged.manifest.animated)
        putInt("stickerCount", staged.manifest.stickers.size)
        putDouble("totalBytes", staged.totalBytes.toDouble())
        putArray("previewUris", Arguments.createArray().apply {
          staged.manifest.stickers.forEach { pushString(Uri.fromFile(File(staged.dir, it.fileName)).toString()) }
        })
      })
      error != null -> promise.resolve(Arguments.createMap().apply { putString("error", error) })
      else -> promise.resolve(null)
    }
  }

  @ReactMethod
  fun acceptIncomingPack(promise: Promise) {
    worker.execute {
      try {
        promise.resolve(IncomingPack.accept(reactContext))
      } catch (e: Exception) {
        promise.reject("IMPORT_ERR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun discardIncomingPack(promise: Promise) {
    IncomingPack.discard(reactContext)
    promise.resolve(true)
  }

  /** Tab a widget asked for ("create" / "packs"), cleared on read; null if none. */
  @ReactMethod
  fun consumePendingTab(promise: Promise) {
    val tab = WaStickerShareHolder.pendingTab
    WaStickerShareHolder.pendingTab = null
    promise.resolve(tab)
  }

  @ReactMethod
  fun getShareTargets(promise: Promise) {
    val arr = Arguments.createArray()
    StickerShare.installedTargets(reactContext).forEach { arr.pushString(it) }
    promise.resolve(arr)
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
