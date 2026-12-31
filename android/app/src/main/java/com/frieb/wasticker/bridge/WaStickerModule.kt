package com.frieb.wasticker.bridge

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
import com.frieb.wasticker.StickerCaptureWatcherService
import com.frieb.wasticker.StickerWidgets
import com.frieb.wasticker.capture.InstalledApps
import com.frieb.wasticker.capture.OverlayPrefs
import com.frieb.wasticker.capture.ScreenshotApps
import com.frieb.wasticker.media.ColorSampler
import com.frieb.wasticker.media.GalleryMediaQuery
import com.frieb.wasticker.media.GalleryThumbnails
import com.frieb.wasticker.media.MediaInspector
import com.frieb.wasticker.media.NewStickerSources
import com.frieb.wasticker.media.Slideshow
import com.frieb.wasticker.media.SoundPreview
import com.frieb.wasticker.media.SoundRecorder
import com.frieb.wasticker.media.StillFrame
import com.frieb.wasticker.media.SubjectCutout
import com.frieb.wasticker.packs.IncomingPack
import com.frieb.wasticker.packs.PackShare
import com.frieb.wasticker.packs.PackTrash
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.StickerShare
import com.frieb.wasticker.packs.StickerSoundWarning
import com.frieb.wasticker.packs.WhatsAppSoundUpdate
import com.frieb.wasticker.packs.deleteSticker
import com.frieb.wasticker.packs.reorderStickers
import com.frieb.wasticker.packs.setPackSoundsMuted
import com.frieb.wasticker.packs.setStickerEmojis
import com.frieb.wasticker.render.CornerFillPreview
import com.frieb.wasticker.render.ExportCancel
import com.frieb.wasticker.render.ImageOrientation
import com.frieb.wasticker.render.StraightenAngle
import com.frieb.wasticker.system.BackGestureGuard
import com.frieb.wasticker.system.EmojiGlyphs
import com.frieb.wasticker.system.HangWatchdog
import com.frieb.wasticker.system.MediaAccess
import com.frieb.wasticker.system.StickerHaptics
import com.frieb.wasticker.system.StorageUsage
import com.frieb.wasticker.widgets.PlacedWidgets
import com.frieb.wasticker.widgets.WidgetPrefs
import java.util.concurrent.Executors

/**
 * The React Native module "WaStickerModule": every method JS can call (see src/native/bridge/).
 * Methods stay thin; the work lives in StickerCalls, PackCalls, MediaCalls and SystemCalls.
 * Flows that wait for another Activity (picker, WhatsApp, delete request, permissions) are in ActivityRequests.
 */
class WaStickerModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), ActivityEventListener {

  private val worker = Executors.newCachedThreadPool()

  /** Frame analysis (detect…, timeline thumbnails): at most two at once, so big videos can't exhaust memory. */
  private val analysis = Executors.newFixedThreadPool(2)
  private val requests = ActivityRequests(reactContext, worker)
  private val camera = CameraCapture(reactContext, worker)
  private val events = JsEvents(reactContext)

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

  /** Runs a quick [block] on the calling thread and resolves true. */
  private inline fun resolveTrue(promise: Promise, block: () -> Unit) {
    block()
    promise.resolve(true)
  }

  /** Like [async], but cut-out errors keep their own code (e.g. no ML Kit). */
  private fun asyncCutout(promise: Promise, block: () -> Any?) {
    worker.execute {
      try {
        HangWatchdog.markBusy(reactContext, "Freistellen")
        promise.resolve(block())
      } catch (e: SubjectCutout.CutoutException) {
        promise.reject(e.code, e.message, e)
      } catch (e: Throwable) {
        promise.reject("CUTOUT_ERR", e.message, e)
      } finally {
        HangWatchdog.markBusy(reactContext, null)
      }
    }
  }

  // ---- Events to JS ----

  private fun emit(event: String, payload: Any?) = events.emit(event, payload)

  fun emitSharedMedia(map: Map<String, Any>) = emit("onSharedMedia", map.toWritableMap())

  fun emitSharedMediaFailed(message: String) = emit("onSharedMediaFailed", message)

  fun emitOpenTab(tab: String) = emit("onOpenTab", tab)

  fun emitIncomingPack() = emit("onIncomingPack", null)

  fun emitWatcherStateChanged(running: Boolean) = emit("onWatcherStateChanged", running)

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
  fun clearSharedMedia(promise: Promise) = resolveTrue(promise) { WaStickerShareHolder.pendingMedia = null }

  /** Why the last shared, dropped or caught file could not be opened (once), or null. */
  @ReactMethod
  fun takeSharedMediaError(promise: Promise) {
    val message = WaStickerShareHolder.pendingError
    WaStickerShareHolder.pendingError = null
    promise.resolve(message)
  }

  @ReactMethod
  fun requestMediaPermissions(promise: Promise) = requests.requestMediaPermissions(promise)

  /** "full", "partial" (only photos picked in Android's dialog) or "none"; never asks. */
  @ReactMethod
  fun getMediaAccess(promise: Promise) = promise.resolve(MediaAccess.of(reactContext).key)

  /** Android's photo dialog again, to get from single photos to all; resolves like getMediaAccess. */
  @ReactMethod
  fun requestAllMedia(promise: Promise) = requests.requestAllMedia(promise)

  @ReactMethod
  fun pickMedia(promise: Promise) = requests.pickMedia(promise)

  /** "Foto aufnehmen": the camera app, then the photo inspected; null when cancelled. */
  @ReactMethod
  fun takePhoto(promise: Promise) = camera.takePhoto(promise)

  /** Deletes a gallery item; Android asks the person first (Android 11+). */
  @ReactMethod
  fun deleteGalleryMedia(uriString: String, promise: Promise) = requests.deleteGalleryMedia(uriString, promise)

  @ReactMethod
  fun getLatestGalleryMedia(promise: Promise) =
    async(promise, "GALLERY_ERR") { MediaCalls.latestGalleryMedia(reactContext) }

  @ReactMethod
  fun getGalleryMediaPage(
    filter: String,
    sortAsc: Boolean,
    limit: Int,
    offset: Int,
    fromSec: Double,
    toSec: Double,
    fileNameQuery: String,
    promise: Promise
  ) = async(promise, "GALLERY_ERR") {
    GalleryMediaQuery.queryPage(
      reactContext,
      filter,
      sortAsc,
      limit,
      offset,
      fromSec.toLong(),
      toSec.toLong(),
      fileNameQuery
    )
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

  /** Gallery multi-select: these wait in the Sticker-Magnet inbox (first one goes to the editor in JS). */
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

  /** "Als Animation": 2 to 10 photos as one animated sticker source, inspected like a GIF. */
  @ReactMethod
  fun createSlideshow(uris: ReadableArray, promise: Promise) = async(promise, "SLIDESHOW_ERR") {
    val file = Slideshow.build(reactContext, uris.toStringList().map { Uri.parse(it) })
    MediaInspector.inspect(reactContext, Uri.fromFile(file)).toWritableMap()
  }

  /** "Als Standbild": the frame at [atMs] of a video or GIF as a photo, inspected like any media. */
  @ReactMethod
  fun extractStillFrame(uriString: String, kind: String, atMs: Double, promise: Promise) =
    async(promise, "STILL_ERR") {
      val file = StillFrame.write(reactContext, Uri.parse(uriString), kind, atMs.toLong())
      MediaInspector.inspect(reactContext, Uri.fromFile(file)).toWritableMap()
    }

  /** Editor pipette: colour of the photo [uriString] at [nx], [ny] (0..1) as "#RRGGBB". */
  @ReactMethod
  fun sampleColor(uriString: String, nx: Double, ny: Double, promise: Promise) =
    async(promise, "SAMPLE_ERR") {
      ColorSampler.sample(reactContext, Uri.parse(uriString), nx, ny)
    }

  /** "Drehen" / "Spiegeln": a turned and/or mirrored copy of a photo, inspected like any media. */
  @ReactMethod
  fun orientImage(
    uriString: String,
    quarterTurns: Int,
    flipH: Boolean,
    angleDeg: Double,
    @Suppress("UNUSED_PARAMETER") corners: String,
    promise: Promise
  ) =
    async(promise, "ORIENT_ERR") {
      val file = ImageOrientation.writeOriented(
        reactContext,
        Uri.parse(uriString),
        quarterTurns,
        flipH,
        angleDeg
      )
      MediaInspector.inspect(reactContext, Uri.fromFile(file)).toWritableMap()
    }

  @ReactMethod
  fun detectStraightenAngle(uriString: String, promise: Promise) =
    analysis.runAsync(promise, "STRAIGHTEN_ERR") {
      StraightenAngle.detect(reactContext, Uri.parse(uriString))
    }

  @ReactMethod
  fun previewCornerFill(
    uriString: String,
    kind: String,
    atMs: Double,
    crop: ReadableMap,
    fill: ReadableMap,
    promise: Promise
  ) =
    analysis.runAsync(promise, "CORNER_PREVIEW_ERR") {
      CornerFillPreview.render(
        reactContext,
        Uri.parse(uriString),
        kind,
        atMs.toLong(),
        floatArrayOf(
          crop.optFloat("x", 0f),
          crop.optFloat("y", 0f),
          crop.optFloat("width", 1f),
          crop.optFloat("height", 1f)
        ),
        fill.cornerFillOptions()
      )
    }

  // ---- Editor and export ----

  @ReactMethod
  fun layoutMemeText(options: ReadableMap, promise: Promise) = async(promise, "LAYOUT_TEXT_FAILED") {
    StickerCalls.layoutMemeText(reactContext, options)
  }

  @ReactMethod
  fun detectSmartCrop(uriString: String, kind: String, promise: Promise) =
    analysis.runAsync(promise, "DETECT_ERR") { StickerCalls.detectSmartCrop(reactContext, uriString, kind) }

  @ReactMethod
  fun findCropEdges(uriString: String, kind: String, atMs: Double, promise: Promise) =
    analysis.runAsync(promise, "EDGE_SCAN_ERR") {
      StickerCalls.findCropEdges(reactContext, Uri.parse(uriString), kind, atMs.toLong())
    }

  @ReactMethod
  fun getCropLoupeFrame(uriString: String, kind: String, atMs: Double, promise: Promise) =
    analysis.runAsync(promise, "LOUPE_FRAME_ERR") {
      StillFrame.writeLoupeFrame(reactContext, Uri.parse(uriString), kind, atMs.toLong())?.toString()
    }

  /** "Start und Ende erkennen": one loop of the GIF inside the crop of a recording; null when none. */
  @ReactMethod
  fun detectLoop(uriString: String, crop: ReadableMap, fromMs: Double, promise: Promise) =
    analysis.runAsync(promise, "DETECT_ERR") {
      StickerCalls.detectLoop(reactContext, uriString, crop, fromMs.toLong())
    }

  /** "Tippe aufs GIF": the frame around a tapped point (0..1 on the media); null when none is found. */
  @ReactMethod
  fun detectCropAtPoint(uriString: String, kind: String, x: Double, y: Double, atMs: Double, promise: Promise) =
    analysis.runAsync(promise, "DETECT_ERR") {
      StickerCalls.detectCropAtPoint(reactContext, uriString, kind, x, y, atMs)
    }

  /** "Freistellen": finds the subjects; PNGs with transparent background ([CutoutCalls.segmentSubject]). */
  @ReactMethod
  fun segmentSubject(uriString: String, options: ReadableMap?, promise: Promise) = asyncCutout(promise) {
    CutoutCalls.segmentSubject(reactContext, uriString, options)
  }

  /** Chosen subjects plus pen strokes as one cut-out; returns a new PNG each time. */
  @ReactMethod
  fun refineCutout(options: ReadableMap, promise: Promise) = asyncCutout(promise) {
    CutoutCalls.refineCutout(reactContext, options)
  }

  @ReactMethod
  fun renderStickerPreview(options: ReadableMap, promise: Promise) = async(promise, "PREVIEW_ERR") {
    // "Freistellen" on a video: the preview shows "Frame x von y" (same event as saving).
    StickerCalls.renderStickerPreview(reactContext, options, events.exportProgress())
  }

  @ReactMethod
  fun getTimelineThumbnails(uriString: String, kind: String, count: Int, promise: Promise) {
    analysis.runAsync(promise, "THUMBS_ERR") {
      StickerCalls.getTimelineThumbnails(reactContext, uriString, kind, count)
    }
  }

  /** "Trimmen → Frames": every frame of the range with its start time and a small picture. */
  @ReactMethod
  fun getFrameStrip(uriString: String, kind: String, startMs: Double, endMs: Double, promise: Promise) {
    analysis.runAsync(promise, "FRAMES_ERR") {
      StickerCalls.getFrameStrip(reactContext, uriString, kind, startMs.toLong(), endMs.toLong())
    }
  }

  /** "Ton": whether a source has sound, its length and waveform peaks for the sound track. */
  @ReactMethod
  fun getSoundInfo(uriString: String, buckets: Int, promise: Promise) {
    analysis.runAsync(promise, "SOUND_ERR") { SoundCalls.soundInfo(reactContext, uriString, buckets) }
  }

  /** "Ton": builds a WhatsApp sticker sound (Opus/m4a) from a source and the recipe; null without sound. */
  @ReactMethod
  fun buildStickerSound(options: ReadableMap, promise: Promise) =
    async(promise, "SOUND_ERR") { SoundCalls.buildStickerSound(reactContext, options) }

  /** "Ton → Datei": picks one audio file; a cached copy's uri, or null when cancelled. */
  @ReactMethod
  fun pickAudioFile(promise: Promise) = requests.pickAudioFile(promise)

  /** "Ton": plays a sound for the preview (one at a time). */
  @ReactMethod
  fun playSoundPreview(uriString: String, loop: Boolean, volume: Double, promise: Promise) =
    async(promise, "SOUND_ERR") { SoundCalls.playPreview(reactContext, uriString, loop, volume.toFloat()) }

  /** Keeps the preview sound at the picture's position; below 0 = pause. Same thread as stop, so in order. */
  @ReactMethod
  fun followSoundPreview(uriString: String, positionMs: Double, promise: Promise) {
    try {
      SoundPreview.follow(reactContext, Uri.parse(uriString), positionMs.toLong())
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("SOUND_ERR", e.message, e)
    }
  }

  @ReactMethod
  fun stopSoundPreview(promise: Promise) = resolveTrue(promise) { SoundPreview.stop() }

  /** "Aufnahme" (#345): asks for the microphone once; true when it may be used. */
  @ReactMethod
  fun requestMicPermission(promise: Promise) = requests.requestMicPermission(promise)

  @ReactMethod
  fun startSoundRecording(promise: Promise) =
    async(promise, "RECORD_ERR") {
      SoundPreview.stop()
      SoundRecorder.start(reactContext)
      // The running picture may have started it again in between.
      SoundPreview.stop()
      true
    }

  /** Level 0..1 and ms since the start, polled for the bouncing wave and the timer. */
  @ReactMethod
  fun getRecordingLevel(promise: Promise) =
    promise.resolve(
      Arguments.createMap().apply {
        putDouble("level", SoundRecorder.level())
        putDouble("elapsedMs", SoundRecorder.elapsedMs().toDouble())
      },
    )

  /** Ends the recording: its file uri, or null when it could not be kept. */
  @ReactMethod
  fun stopSoundRecording(promise: Promise) = async(promise, "RECORD_ERR") { SoundRecorder.stop() }

  @ReactMethod
  fun cancelSoundRecording(promise: Promise) = resolveTrue(promise) { SoundRecorder.cancel() }

  @ReactMethod
  fun stickerSound(packId: String, fileName: String, promise: Promise) =
    async(promise, "SOUND_ERR") { SoundCalls.stickerSound(reactContext, packId, fileName) }

  @ReactMethod
  fun stageStickerSound(packId: String, fileName: String, promise: Promise) =
    async(promise, "SOUND_ERR") { SoundCalls.stageStickerSound(reactContext, packId, fileName) }

  @ReactMethod
  fun removeStickerSound(packId: String, fileName: String, promise: Promise) =
    async(promise, "SOUND_ERR") { SoundCalls.removeWithUndo(reactContext, packId, fileName) }

  @ReactMethod
  fun restoreRemovedStickerSound(packId: String, fileName: String, uri: String, promise: Promise) =
    async(promise, "SOUND_ERR") { SoundCalls.restoreRemovedSound(reactContext, packId, fileName, uri) }

  /** "Ton": puts a built sound on a saved sticker, or removes it (null). */
  @ReactMethod
  fun setStickerSound(packId: String, fileName: String, soundUri: String?, promise: Promise) =
    async(promise, "SOUND_ERR") { SoundCalls.attachStickerSound(reactContext, packId, fileName, soundUri) }

  @ReactMethod
  fun createAndAddSticker(options: ReadableMap, promise: Promise) {
    ExportCancel.current.reset()
    worker.execute { StickerExportCall.run(reactContext, options, events.exportProgress(), promise) }
  }

  /** Starts making the sticker in the background while the preview is open ("Weiter"). */
  @ReactMethod
  fun prepareSticker(options: ReadableMap, promise: Promise) = resolveTrue(promise) {
    PreparedSticker.prepare(reactContext, options)
  }

  /** The preview closed: drop the sticker prepared for it. */
  @ReactMethod
  fun discardPreparedSticker(promise: Promise) = resolveTrue(promise) { PreparedSticker.discard() }

  /** "Abbrechen" while a sticker is being made: createAndAddSticker then rejects with EXPORT_CANCELLED. */
  @ReactMethod
  fun cancelStickerExport(promise: Promise) = resolveTrue(promise) { ExportCancel.current.request() }

  // ---- Packs ----

  @ReactMethod
  fun getPacks(promise: Promise) = async(promise, "GET_PACKS_ERR") { PackCalls.allPacks(reactContext) }

  @ReactMethod
  fun isStickerDragMultiWindow(promise: Promise) = promise.resolve(
    reactContext.currentActivity?.isInMultiWindowMode == true
  )

  @ReactMethod
  fun startStickerDrag(viewTag: Int, packId: String, fileName: String, multiWindowOnly: Boolean, promise: Promise) {
    StickerDragOut.start(
      reactContext,
      reactContext.currentActivity,
      worker,
      viewTag,
      packId,
      fileName,
      multiWindowOnly,
      promise
    )
  }

  @ReactMethod
  fun findDuplicateStickers(promise: Promise) = async(promise, "FIND_DUPLICATES_ERR") {
    PackCalls.findDuplicateStickers(reactContext)
  }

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

  /** "Mülleimer": deleted packs and stickers of the last 30 days, newest first. */
  @ReactMethod
  fun getTrash(promise: Promise) = async(promise, "TRASH_ERR") { TrashCalls.list(reactContext) }

  /** Puts a trash item back; resolves all packs. */
  @ReactMethod
  fun restoreFromTrash(id: String, promise: Promise) = async(promise, "TRASH_ERR") {
    PackTrash.restore(reactContext, id)
    PackCalls.allPacks(reactContext)
  }

  /** Deletes one trash item for good; resolves the new trash list. */
  @ReactMethod
  fun deleteFromTrash(id: String, promise: Promise) = async(promise, "TRASH_ERR") {
    PackTrash.delete(reactContext, id)
    TrashCalls.list(reactContext)
  }

  @ReactMethod
  fun emptyTrash(promise: Promise) = async(promise, "TRASH_ERR") {
    PackTrash.empty(reactContext)
    TrashCalls.list(reactContext)
  }

  @ReactMethod
  fun copyStickerToPack(packIdentifier: String, fileName: String, targetPackIdentifier: String, promise: Promise) =
    async(promise, "COPY_ERR") {
      StickerShare.copyToPack(reactContext, packIdentifier, fileName, targetPackIdentifier)
      PackCalls.allPacks(reactContext)
    }

  /** "Auf ein Pack ziehen": moves a sticker into another pack; it does not go to the "Mülleimer". */
  @ReactMethod
  fun moveStickerToPack(packIdentifier: String, fileName: String, targetPackIdentifier: String, promise: Promise) =
    async(promise, "MOVE_ERR") {
      StickerShare.copyToPack(reactContext, packIdentifier, fileName, targetPackIdentifier)
      StickerPackStore.deleteSticker(reactContext, packIdentifier, fileName, toTrash = false)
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

  /** Serves the pack to WhatsApp without sounds (true) or with them again (false). */
  @ReactMethod
  fun setPackSoundsMuted(packIdentifier: String, muted: Boolean, promise: Promise) =
    async(promise, "SOUND_MUTE_ERR") { StickerPackStore.setPackSoundsMuted(reactContext, packIdentifier, muted) }

  /** The staged received pack, `{ error }` if the last file was invalid, or null. */
  @ReactMethod
  fun getIncomingPack(promise: Promise) = promise.resolve(PackCalls.incomingPack())

  @ReactMethod
  fun acceptIncomingPack(promise: Promise) = async(promise, "IMPORT_ERR") { IncomingPack.accept(reactContext) }

  @ReactMethod
  fun discardIncomingPack(promise: Promise) = resolveTrue(promise) { IncomingPack.discard(reactContext) }

  // ---- Sharing and WhatsApp ----

  /** Exports the stickers in [format] and opens [target] (or the system chooser). */
  @ReactMethod
  fun shareStickers(
    packIdentifier: String,
    fileNames: ReadableArray,
    format: String,
    target: String,
    background: String,
    promise: Promise
  ) =
    async(promise, "SHARE_ERR") {
      val fmt = StickerShare.Format.from(format)
      val files = StickerShare.exportAll(
        reactContext,
        packIdentifier,
        fileNames.toStringList(),
        fmt,
        android.graphics.Color.parseColor(background)
      )
      startShareIntent(StickerShare.share(reactContext, files, fmt, target))
      true
    }

  /** Saves the stickers in [format] to Pictures/Instant-Sticker; resolves the number saved. */
  @ReactMethod
  fun saveStickersToGallery(
    packIdentifier: String,
    fileNames: ReadableArray,
    format: String,
    background: String,
    promise: Promise,
  ) =
    async(promise, "GALLERY_SAVE_ERR") {
      val fmt = StickerShare.Format.from(format)
      val files = StickerShare.exportAll(
        reactContext,
        packIdentifier,
        fileNames.toStringList(),
        fmt,
        android.graphics.Color.parseColor(background)
      )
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
  fun refreshWhatsAppSoundSupport(promise: Promise) =
    async(promise, "SOUND_UPDATE_ERR") {
      WhatsAppSoundUpdate.refresh(reactContext)
      null
    }

  @ReactMethod
  fun claimStickerSoundWarning(packId: String, activating: Boolean, promise: Promise) =
    async(promise, "SOUND_WARNING_ERR") { StickerSoundWarning.claim(reactContext, packId, activating) }

  @ReactMethod
  fun openWhatsApp(promise: Promise) = promise.resolve(SystemCalls.openWhatsApp(reactContext))

  // ---- Sticker-Magnet ----

  @ReactMethod
  fun getCapturedInbox(promise: Promise) = async(promise, "INBOX_ERR") { MediaCalls.capturedInbox(reactContext) }

  @ReactMethod
  fun removeCapturedItem(uriString: String, promise: Promise) = async(promise, "INBOX_DEL_ERR") {
    OverlayPrefs.removeFromInbox(reactContext, uriString)
    true
  }

  @ReactMethod
  fun keepCapturedItem(uriString: String, mimeType: String, promise: Promise) = async(promise, "INBOX_ERR") {
    OverlayPrefs.keepInInbox(reactContext, Uri.parse(uriString), mimeType)
  }

  @ReactMethod
  fun clearCapturedInbox(promise: Promise) {
    async(promise, "INBOX_ERR") {
      OverlayPrefs.clearInbox(reactContext)
      true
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

  /** Starts or stops Sticker-Magnet; asks for the notification permission first on Android 13+. */
  @ReactMethod
  fun setWatcherRunning(enabled: Boolean, promise: Promise) = requests.setWatcherRunning(enabled, promise)

  @ReactMethod
  fun requestAddQuickTile(promise: Promise) {
    try {
      SystemCalls.requestAddQuickTile(reactContext) {
        if (it == "added" || it == "already_added") OverlayPrefs.setQuickTileAdded(reactContext, true)
        promise.resolve(it)
      }
    } catch (e: Exception) {
      promise.reject("TILE_ERR", e.message, e)
    }
  }

  /** Whether the "Sticker-Magnet" tile is already in the quick settings (as far as the app knows). */
  @ReactMethod
  fun isQuickTileAdded(promise: Promise) = promise.resolve(OverlayPrefs.isQuickTileAdded(reactContext))

  // ---- Saved settings ----

  @ReactMethod
  fun getAppearanceMode(promise: Promise) = promise.resolve(OverlayPrefs.getAppearanceMode(reactContext))

  @ReactMethod
  fun saveEditorDraft(json: String, promise: Promise) = async(promise, "EDITOR_DRAFT_WRITE") {
    EditorDraftStore.save(reactContext, json)
    null
  }

  @ReactMethod
  fun loadEditorDraft(promise: Promise) = async(promise, "EDITOR_DRAFT_READ") {
    EditorDraftStore.load(reactContext)
  }

  /** "Wieder bearbeiten": keeps the editor state of a saved sticker; false when not kept. */
  @ReactMethod
  fun saveStickerProject(packId: String, fileName: String, json: String, promise: Promise) =
    async(promise, "STICKER_PROJECT_WRITE") {
      StickerProjectStore.save(reactContext, packId, fileName, json)
    }

  /** The editor state of a pack sticker, or null for stickers saved before projects existed. */
  @ReactMethod
  fun loadStickerProject(packId: String, fileName: String, promise: Promise) =
    async(promise, "STICKER_PROJECT_READ") {
      StickerProjectStore.load(reactContext, packId, fileName)
    }

  @ReactMethod
  fun discardEditorDraft(id: String, promise: Promise) = async(promise, "EDITOR_DRAFT_REMOVE") {
    EditorDraftStore.discard(reactContext, id)
    null
  }

  @ReactMethod
  fun setAppearanceMode(
    mode: String,
    promise: Promise
  ) = resolveTrue(promise) { OverlayPrefs.setAppearanceMode(reactContext, mode) }

  @ReactMethod
  fun isOnboardingDone(promise: Promise) = promise.resolve(OverlayPrefs.isOnboardingDone(reactContext))

  @ReactMethod
  fun setOnboardingDone(
    done: Boolean,
    promise: Promise
  ) = resolveTrue(promise) { OverlayPrefs.setOnboardingDone(reactContext, done) }

  @ReactMethod
  fun isHapticsEnabled(promise: Promise) = promise.resolve(OverlayPrefs.isHapticsEnabled(reactContext))

  /** The emojis of [emojis] the phone's font cannot draw (shown as a box), so the Sticker tab hides them. */
  @ReactMethod
  fun missingEmojis(emojis: ReadableArray, promise: Promise) {
    val list = emojis.toStringList()
    worker.execute {
      try {
        promise.resolve(Arguments.fromList(EmojiGlyphs.missingOnDevice(list)))
      } catch (e: Exception) {
        promise.reject("EMOJI_CHECK_FAILED", e.message, e)
      }
    }
  }

  /** Small saved values for JS ("Mein Stil" …); null when nothing is saved. */
  @ReactMethod
  fun getAppValue(key: String, promise: Promise) = promise.resolve(OverlayPrefs.getAppValue(reactContext, key))

  @ReactMethod
  fun setAppValue(
    key: String,
    value: String?,
    promise: Promise
  ) = resolveTrue(promise) {
    OverlayPrefs.setAppValue(reactContext, key, value)
    if (key == WidgetPrefs.COLOR_WAY_KEY) StickerWidgets.updateAll(reactContext)
  }

  /** The widgets on the home screen with their color, for the settings. */
  @ReactMethod
  fun getPlacedWidgets(promise: Promise) {
    worker.execute {
      try {
        val list = Arguments.createArray()
        for (widget in PlacedWidgets.list(reactContext)) {
          list.pushMap(
            Arguments.createMap().apply {
              putInt("id", widget.id)
              putString("name", widget.name)
              putString("color", widget.colorHex)
              putString("colorName", widget.colorName)
            }
          )
        }
        promise.resolve(list)
      } catch (e: Exception) {
        promise.reject("WIDGETS_FAILED", e.message, e)
      }
    }
  }

  /** Opens "Widget anpassen" for one widget on the home screen. */
  @ReactMethod
  fun openWidgetSettings(widgetId: Int, promise: Promise) = resolveTrue(promise) {
    reactContext.startActivity(PlacedWidgets.settingsIntent(reactContext, widgetId))
  }

  @ReactMethod
  fun setHapticsEnabled(
    enabled: Boolean,
    promise: Promise
  ) = resolveTrue(promise) { OverlayPrefs.setHapticsEnabled(reactContext, enabled) }

  /** Fire-and-forget haptic (see HapticSpecs); the JS side checks the "Vibration" switch. */
  @ReactMethod
  fun haptic(kind: String) {
    haptics.play(kind)
  }

  /**
   * No edge back gesture in the band topDp..topDp+heightDp (measureInWindow dp),
   * left and right; heightDp 0 clears it. Used by the trim strip.
   */
  @ReactMethod
  fun setBackGestureGuard(
    topDp: Double,
    heightDp: Double,
  ) {
    val activity = reactContext.currentActivity ?: return
    activity.runOnUiThread { BackGestureGuard.apply(activity.window.decorView, topDp, heightDp) }
  }

  /** "Nur bestimmte Apps": app names from screenshots already on the phone. */
  @ReactMethod
  fun getScreenshotApps(promise: Promise) = async(promise, "SCREENSHOT_APPS_ERR") {
    Arguments.fromList(ScreenshotApps.fromGallery(reactContext))
  }

  /** "Nur bestimmte Apps → Andere App suchen": apps with a launcher icon (name, package, icon uri). */
  @ReactMethod
  fun getLaunchableApps(promise: Promise) = async(promise, "INSTALLED_APPS_ERR") {
    Arguments.createArray().apply {
      for (app in InstalledApps.list(reactContext)) {
        pushMap(
          Arguments.createMap().apply {
            putString("label", app.label)
            putString("packageName", app.packageName)
            putString("iconUri", app.iconUri)
          }
        )
      }
    }
  }

  /** Phone manufacturer for shortcut instructions. */
  @ReactMethod
  fun getManufacturer(promise: Promise) = promise.resolve(android.os.Build.MANUFACTURER)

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

  /** "Speicherplatz": bytes used by the packs and by the cache. */
  @ReactMethod
  fun getStorageUsage(promise: Promise) = async(promise, "STORAGE_ERR") {
    Arguments.createMap().apply {
      putDouble("packsBytes", StorageUsage.sizeOf(StickerPackStore.rootDir(reactContext)).toDouble())
      putDouble("cacheBytes", StorageUsage.sizeOf(reactContext.cacheDir).toDouble())
    }
  }

  /** "Zwischenspeicher leeren": deletes the whole app cache; resolves the bytes freed. */
  @ReactMethod
  fun clearCache(promise: Promise) = async(promise, "CLEAR_CACHE_ERR") {
    StorageUsage.clear(reactContext.cacheDir).toDouble()
  }

  /** Tab a widget asked for ("create" / "packs"), cleared on read; null if none. */
  @ReactMethod
  fun consumePendingTab(promise: Promise) {
    val tab = WaStickerShareHolder.pendingTab
    WaStickerShareHolder.pendingTab = null
    promise.resolve(tab)
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    requests.onActivityResult(requestCode, resultCode, data)
    camera.onActivityResult(requestCode, resultCode)
  }

  override fun onNewIntent(intent: Intent) {
    WaStickerShareHolder.handleIncomingIntent(reactContext, intent)
  }
}
