package com.frieb.wasticker

import android.app.Activity
import android.content.Intent
import android.net.Uri
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.common.LifecycleState
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File
import java.util.concurrent.Executors

/**
 * The React Native module "WaStickerModule": every method JS can call (see src/native/bridge/).
 * Methods stay thin; the work lives in StickerCalls, PackCalls, MediaCalls and SystemCalls.
 * Flows that wait for another Activity (picker, WhatsApp, delete request, permissions) are in ActivityRequests.
 */
class WaStickerModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), ActivityEventListener {

  private val worker = Executors.newCachedThreadPool()
  private val requests = ActivityRequests(reactContext, worker)

  private val haptics by lazy { StickerHaptics(reactContext) }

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

  private fun async(promise: Promise, errorCode: String, block: () -> Any?) =
    worker.runAsync(promise, errorCode, block)

  /** Like [async], but cut-out errors keep their own code (e.g. no ML Kit). */
  private fun asyncCutout(promise: Promise, block: () -> Any?) {
    worker.execute {
      try {
        promise.resolve(block())
      } catch (e: SubjectCutout.CutoutException) {
        promise.reject(e.code, e.message, e)
      } catch (e: Exception) {
        promise.reject("CUTOUT_ERR", e.message, e)
      }
    }
  }

  // ---- Events to JS ----

  private fun emit(event: String, payload: Any?) {
    try {
      if (reactContext.hasActiveReactInstance()) {
        reactContext
          .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit(event, payload)
      }
    } catch (_: Exception) {}
  }

  fun emitSharedMedia(map: Map<String, Any>) = emit("onSharedMedia", map.toWritableMap())

  fun emitOpenTab(tab: String) = emit("onOpenTab", tab)

  fun emitIncomingPack() = emit("onIncomingPack", null)

  fun emitWatcherStateChanged(running: Boolean) = emit("onWatcherStateChanged", running)

  /** Export progress for the ring in "Sticker wird erstellt", at most every 2 %. */
  private fun throttledProgress(): ExportProgress {
    var lastPercent = -1
    return ExportProgress { fraction, phase, done, total ->
      val percent = (fraction * 100).toInt()
      if (percent - lastPercent >= 2 || phase == "read") {
        lastPercent = percent
        StickerExportService.progress(reactContext, percent)
        emit(
          "onExportProgress",
          Arguments.createMap().apply {
            putDouble("fraction", fraction.toDouble())
            putString("phase", phase)
            putInt("done", done)
            putInt("total", total)
          }
        )
      }
    }
  }

  @ReactMethod
  fun addListener(eventName: String) {
    // Required for RN NativeEventEmitter
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Required for RN NativeEventEmitter
  }

  // ---- Media in ----

  @ReactMethod
  fun getInitialSharedMedia(promise: Promise) = promise.resolve(WaStickerShareHolder.pendingMedia?.toWritableMap())

  @ReactMethod
  fun clearSharedMedia(promise: Promise) {
    WaStickerShareHolder.pendingMedia = null
    promise.resolve(true)
  }

  @ReactMethod
  fun requestMediaPermissions(promise: Promise) = requests.requestMediaPermissions(promise)

  @ReactMethod
  fun pickMedia(promise: Promise) = requests.pickMedia(promise)

  /** Deletes a gallery item; Android asks the person first (Android 11+). */
  @ReactMethod
  fun deleteGalleryMedia(uriString: String, promise: Promise) = requests.deleteGalleryMedia(uriString, promise)

  @ReactMethod
  fun getLatestGalleryMedia(promise: Promise) =
    worker.execute { promise.resolve(MediaCalls.latestGalleryMedia(reactContext)) }

  @ReactMethod
  fun getGalleryMediaPage(
    filter: String,
    sortAsc: Boolean,
    limit: Int,
    offset: Int,
    fromSec: Double,
    toSec: Double,
    promise: Promise
  ) = async(promise, "GALLERY_ERR") {
    GalleryMediaQuery.queryPage(reactContext, filter, sortAsc, limit, offset, fromSec.toLong(), toSec.toLong())
  }

  /** Small cached tiles for gallery items (Android thumbnails), "" where there is none. */
  @ReactMethod
  fun getGalleryThumbnails(uris: ReadableArray, promise: Promise) = async(promise, "THUMB_ERR") {
    Arguments.fromList(GalleryThumbnails.forUris(reactContext, uris.toStringList()))
  }

  @ReactMethod
  fun inspectMedia(uriString: String, promise: Promise) = async(promise, "INSPECT_ERR") {
    MediaInspector.inspect(reactContext, Uri.parse(uriString)).toWritableMap()
  }

  /** "Nur Text": an empty, transparent 512×512 canvas, inspected like any media. */
  @ReactMethod
  fun createTextCanvas(promise: Promise) = async(promise, "CANVAS_ERR") {
    MediaInspector.inspect(reactContext, Uri.fromFile(NewStickerSources.textCanvas(reactContext))).toWritableMap()
  }

  /** Gallery multi-select: these wait in the Sticker-Fang inbox (first one goes to the editor in JS). */
  @ReactMethod
  fun queueInInbox(uris: ReadableArray, promise: Promise) = async(promise, "QUEUE_ERR") {
    WaStickerShareHolder.queueInInbox(reactContext, uris.toStringList().map { Uri.parse(it) }, "image/*")
    true
  }

  /** "Aus Zwischenablage": the copied image or video, or null when there is none. */
  @ReactMethod
  fun getClipboardMedia(promise: Promise) = async(promise, "CLIPBOARD_ERR") {
    NewStickerSources.clipboardMedia(reactContext)?.let {
      MediaInspector.inspect(reactContext, Uri.fromFile(it)).toWritableMap()
    }
  }

  /** "Als Standbild": the frame at [atMs] of a video or GIF as a photo, inspected like any media. */
  @ReactMethod
  fun extractStillFrame(uriString: String, kind: String, atMs: Double, promise: Promise) =
    async(promise, "STILL_ERR") {
      val file = StillFrame.write(reactContext, Uri.parse(uriString), kind, atMs.toLong())
      MediaInspector.inspect(reactContext, Uri.fromFile(file)).toWritableMap()
    }

  /** "Drehen" / "Spiegeln": a turned and/or mirrored copy of a photo, inspected like any media. */
  @ReactMethod
  fun orientImage(uriString: String, quarterTurns: Int, flipH: Boolean, promise: Promise) =
    async(promise, "ORIENT_ERR") {
      val file = ImageOrientation.writeOriented(reactContext, Uri.parse(uriString), quarterTurns, flipH)
      MediaInspector.inspect(reactContext, Uri.fromFile(file)).toWritableMap()
    }

  // ---- Editor and export ----

  @ReactMethod
  fun layoutMemeText(options: ReadableMap, promise: Promise) = async(promise, "LAYOUT_TEXT_FAILED") {
    StickerCalls.layoutMemeText(reactContext, options)
  }

  @ReactMethod
  fun detectSmartCrop(uriString: String, kind: String, promise: Promise) =
    worker.execute { promise.resolve(StickerCalls.detectSmartCrop(reactContext, uriString, kind)) }

  /** "Freistellen": writes a PNG of the subject with transparent background. */
  @ReactMethod
  fun segmentSubject(uriString: String, promise: Promise) = asyncCutout(promise) {
    StickerCalls.segmentSubject(reactContext, uriString)
  }

  /** Empty (fully transparent) cut-out for painting the subject in by hand ("Selbst"). */
  @ReactMethod
  fun createBlankCutout(uriString: String, promise: Promise) = asyncCutout(promise) {
    StickerCalls.createBlankCutout(reactContext, uriString)
  }

  /** Brush corrections on a cut-out; returns a new PNG each time. */
  @ReactMethod
  fun refineCutout(options: ReadableMap, promise: Promise) = asyncCutout(promise) {
    StickerCalls.refineCutout(reactContext, options)
  }

  @ReactMethod
  fun renderStickerPreview(options: ReadableMap, promise: Promise) = async(promise, "PREVIEW_ERR") {
    StickerCalls.renderStickerPreview(reactContext, options)
  }

  @ReactMethod
  fun getTimelineThumbnails(uriString: String, kind: String, count: Int, promise: Promise) {
    worker.execute {
      promise.resolve(StickerCalls.getTimelineThumbnails(reactContext, uriString, kind, count))
    }
  }

  @ReactMethod
  fun createAndAddSticker(options: ReadableMap, promise: Promise) {
    val cancel = ExportCancel.current
    cancel.reset()
    worker.execute {
      try {
        val result = StickerCalls.createAndAddSticker(reactContext, options, cancel.guard(throttledProgress()), cancel)
        // "Sticker fertig": the user left the app while the sticker was being made.
        if (reactContext.lifecycleState != LifecycleState.RESUMED) {
          val uri = result.getString("stickerUri")?.let { Uri.parse(it) }
          StickerNotices.showDone(
            reactContext,
            result.getString("packName") ?: "Pack",
            uri?.path?.let { File(it) }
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
          }
        )
      } catch (e: Exception) {
        promise.reject("CREATE_STICKER_ERR", e.message ?: "Konvertierungsfehler", e)
      }
    }
  }

  /** "Abbrechen" while a sticker is being made: createAndAddSticker then rejects with EXPORT_CANCELLED. */
  @ReactMethod
  fun cancelStickerExport(promise: Promise) {
    ExportCancel.current.request()
    promise.resolve(true)
  }

  // ---- Packs ----

  @ReactMethod
  fun getPacks(promise: Promise) = async(promise, "GET_PACKS_ERR") { PackCalls.allPacks(reactContext) }

  @ReactMethod
  fun createPack(name: String, animated: Boolean, promise: Promise) = async(promise, "CREATE_PACK_ERR") {
    StickerPackStore.createCustomPack(reactContext, name, animated)
    PackCalls.allPacks(reactContext)
  }

  @ReactMethod
  fun renamePack(packIdentifier: String, newName: String, promise: Promise) = async(promise, "RENAME_PACK_ERR") {
    PackCalls.serializePacks(reactContext, StickerPackStore.renamePack(reactContext, packIdentifier, newName))
  }

  @ReactMethod
  fun setPackTrayIcon(packIdentifier: String, fileName: String, promise: Promise) = async(promise, "TRAY_ICON_ERR") {
    PackCalls.serializePacks(
      reactContext,
      StickerPackStore.setPackTrayIconFromSticker(reactContext, packIdentifier, fileName)
    )
  }

  @ReactMethod
  fun setStickerEmojis(packIdentifier: String, fileName: String, emojis: ReadableArray, promise: Promise) =
    async(promise, "EMOJI_ERR") {
      PackCalls.serializePacks(
        reactContext,
        StickerPackStore.setStickerEmojis(reactContext, packIdentifier, fileName, emojis.toStringList())
      )
    }

  @ReactMethod
  fun deletePack(packIdentifier: String, promise: Promise) = async(promise, "DELETE_PACK_ERR") {
    PackCalls.serializePacks(reactContext, StickerPackStore.deletePack(reactContext, packIdentifier))
  }

  @ReactMethod
  fun deleteSticker(packIdentifier: String, fileName: String, promise: Promise) = async(promise, "DEL_ERR") {
    PackCalls.serializePacks(reactContext, StickerPackStore.deleteSticker(reactContext, packIdentifier, fileName))
  }

  @ReactMethod
  fun copyStickerToPack(packIdentifier: String, fileName: String, targetPackIdentifier: String, promise: Promise) =
    async(promise, "COPY_ERR") {
      StickerShare.copyToPack(reactContext, packIdentifier, fileName, targetPackIdentifier)
      PackCalls.allPacks(reactContext)
    }

  /** "Reihenfolge": stickers of a pack in this order. */
  @ReactMethod
  fun reorderStickers(packIdentifier: String, fileNames: ReadableArray, promise: Promise) =
    async(promise, "REORDER_ERR") {
      val names = (0 until fileNames.size()).mapNotNull { fileNames.getString(it) }
      StickerPackStore.reorderStickers(reactContext, packIdentifier, names)
      PackCalls.allPacks(reactContext)
    }

  /** Opens WhatsApp's "add pack" dialog; resolves true once WhatsApp confirms. */
  @ReactMethod
  fun activatePackInWhatsApp(packIdentifier: String, promise: Promise) =
    requests.activatePackInWhatsApp(packIdentifier, promise)

  /** The staged received pack, `{ error }` if the last file was invalid, or null. */
  @ReactMethod
  fun getIncomingPack(promise: Promise) = promise.resolve(PackCalls.incomingPack())

  @ReactMethod
  fun acceptIncomingPack(promise: Promise) = async(promise, "IMPORT_ERR") { IncomingPack.accept(reactContext) }

  @ReactMethod
  fun discardIncomingPack(promise: Promise) {
    IncomingPack.discard(reactContext)
    promise.resolve(true)
  }

  // ---- Sharing and WhatsApp ----

  /** Exports the stickers in [format] and opens [target] (or the system chooser). */
  @ReactMethod
  fun shareStickers(
    packIdentifier: String,
    fileNames: ReadableArray,
    format: String,
    target: String,
    promise: Promise
  ) =
    async(promise, "SHARE_ERR") {
      val fmt = StickerShare.Format.from(format)
      val files = StickerShare.exportAll(reactContext, packIdentifier, fileNames.toStringList(), fmt)
      startShareIntent(StickerShare.share(reactContext, files, fmt, target))
      true
    }

  /** Saves the stickers in [format] to Pictures/Instant-Sticker; resolves the number saved. */
  @ReactMethod
  fun saveStickersToGallery(packIdentifier: String, fileNames: ReadableArray, format: String, promise: Promise) =
    async(promise, "GALLERY_SAVE_ERR") {
      val fmt = StickerShare.Format.from(format)
      val files = StickerShare.exportAll(reactContext, packIdentifier, fileNames.toStringList(), fmt)
      files.forEach { StickerShare.saveToGallery(reactContext, it, fmt) }
      files.size
    }

  @ReactMethod
  fun sharePack(packIdentifier: String, mode: String, withExtras: Boolean, target: String, promise: Promise) =
    async(promise, "SHARE_PACK_ERR") {
      startShareIntent(PackShare.share(reactContext, packIdentifier, PackShare.Mode.from(mode), withExtras, target))
      true
    }

  private fun startShareIntent(intent: Intent) =
    SystemCalls.startShareIntent(reactContext, reactContext.currentActivity, intent)

  @ReactMethod
  fun getShareTargets(promise: Promise) {
    val arr = Arguments.createArray()
    StickerShare.installedTargets(reactContext).forEach { arr.pushString(it) }
    promise.resolve(arr)
  }

  /** True when WhatsApp or WhatsApp Business is installed. */
  @ReactMethod
  fun isWhatsAppInstalled(promise: Promise) = promise.resolve(SystemCalls.isWhatsAppInstalled(reactContext))

  @ReactMethod
  fun openWhatsApp(promise: Promise) = promise.resolve(SystemCalls.openWhatsApp(reactContext))

  // ---- Sticker-Fang ----

  @ReactMethod
  fun getCapturedInbox(promise: Promise) = async(promise, "INBOX_ERR") { MediaCalls.capturedInbox(reactContext) }

  @ReactMethod
  fun removeCapturedItem(uriString: String, promise: Promise) = async(promise, "INBOX_DEL_ERR") {
    OverlayPrefs.removeFromInbox(reactContext, uriString)
    true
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
  fun updateOverlaySettings(autoOpenEnabled: Boolean, promise: Promise) {
    OverlayPrefs.setAutoOpenEnabled(reactContext, autoOpenEnabled)
    SystemCalls.requestOverlayPermissionIfNeeded(reactContext, autoOpenEnabled)
    promise.resolve(true)
  }

  @ReactMethod
  fun isWatcherRunning(promise: Promise) = promise.resolve(StickerCaptureWatcherService.isRunning)

  /** Starts or stops Sticker-Fang; asks for the notification permission first on Android 13+. */
  @ReactMethod
  fun setWatcherRunning(enabled: Boolean, promise: Promise) = requests.setWatcherRunning(enabled, promise)

  @ReactMethod
  fun requestAddQuickTile(promise: Promise) {
    try {
      SystemCalls.requestAddQuickTile(reactContext) { promise.resolve(it) }
    } catch (e: Exception) {
      promise.reject("TILE_ERR", e.message, e)
    }
  }

  // ---- Saved settings ----

  @ReactMethod
  fun getAppearanceMode(promise: Promise) = promise.resolve(OverlayPrefs.getAppearanceMode(reactContext))

  @ReactMethod
  fun setAppearanceMode(mode: String, promise: Promise) {
    OverlayPrefs.setAppearanceMode(reactContext, mode)
    promise.resolve(true)
  }

  @ReactMethod
  fun isOnboardingDone(promise: Promise) = promise.resolve(OverlayPrefs.isOnboardingDone(reactContext))

  @ReactMethod
  fun setOnboardingDone(done: Boolean, promise: Promise) {
    OverlayPrefs.setOnboardingDone(reactContext, done)
    promise.resolve(true)
  }

  @ReactMethod
  fun isHapticsEnabled(promise: Promise) = promise.resolve(OverlayPrefs.isHapticsEnabled(reactContext))

  /** Small saved values for JS ("Mein Stil" …); null when nothing is saved. */
  @ReactMethod
  fun getAppValue(key: String, promise: Promise) = promise.resolve(OverlayPrefs.getAppValue(reactContext, key))

  @ReactMethod
  fun setAppValue(key: String, value: String?, promise: Promise) {
    OverlayPrefs.setAppValue(reactContext, key, value)
    promise.resolve(true)
  }

  @ReactMethod
  fun setHapticsEnabled(enabled: Boolean, promise: Promise) {
    OverlayPrefs.setHapticsEnabled(reactContext, enabled)
    promise.resolve(true)
  }

  /** Fire-and-forget haptic (see HapticSpecs); the JS side checks the "Vibration" switch. */
  @ReactMethod
  fun haptic(kind: String) {
    haptics.play(kind)
  }

  /** Installed version name/code and whether the Play Store installed the app ("Update laden" hint). */
  @ReactMethod
  fun getAppVersion(promise: Promise) {
    val v = SystemCalls.appVersion(reactContext)
    promise.resolve(
      Arguments.createMap().apply {
        putString("name", v.name)
        putInt("code", v.code)
        putBoolean("fromStore", v.fromStore)
      },
    )
  }

  /** Tab a widget asked for ("create" / "packs"), cleared on read; null if none. */
  @ReactMethod
  fun consumePendingTab(promise: Promise) {
    val tab = WaStickerShareHolder.pendingTab
    WaStickerShareHolder.pendingTab = null
    promise.resolve(tab)
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) =
    requests.onActivityResult(requestCode, resultCode, data)

  override fun onNewIntent(intent: Intent) {
    WaStickerShareHolder.handleIncomingIntent(reactContext, intent)
  }
}
