package com.frieb.wasticker.bridge

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import com.frieb.wasticker.StickerExportService
import com.frieb.wasticker.capture.OverlayPrefs
import com.frieb.wasticker.media.CropEdgeDetector
import com.frieb.wasticker.media.CutoutGeometry
import com.frieb.wasticker.media.FrameStrip
import com.frieb.wasticker.media.LoopDetector
import com.frieb.wasticker.media.MediaFrames
import com.frieb.wasticker.media.SmartCropDetector
import com.frieb.wasticker.media.StillFrame
import com.frieb.wasticker.media.SubjectCutout
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.WhatsAppWhitelistCheck
import com.frieb.wasticker.packs.addEncodedSticker
import com.frieb.wasticker.render.ExportCancel
import com.frieb.wasticker.render.ExportProgress
import com.frieb.wasticker.render.ExportQuality
import com.frieb.wasticker.render.StickerFonts
import com.frieb.wasticker.render.StickerFrameRenderer
import com.frieb.wasticker.render.StickerTooLargeException
import com.frieb.wasticker.render.WebpStickerEngine
import java.io.ByteArrayOutputStream
import java.io.File

/**
 * Editor and export work behind WaStickerModule: meme-text layout, previews, cut-outs,
 * smart crop and the final sticker. Each call runs on the caller's (worker) thread,
 * returns the map JS gets and throws on failure.
 */
internal object StickerCalls {

  /**
   * One meme text for the editor preview, drawn exactly like the export: a PNG (`image`, data URI)
   * of the box plus `padRatio` on every side, the text size `fontRatio` and the wrapped `lines`.
   * Ratios are relative to the image width. `aspect` is the width/height of the cropped image,
   * `pixelWidth` the width of the crop on screen in px (for a sharp image).
   */
  fun layoutMemeText(context: Context, options: ReadableMap): WritableMap {
    StickerFonts.init(context)
    val item = options.memeTextItem()
    val aspect = options.optFloat("aspect", 1f).coerceIn(0.05f, 20f)
    val pixelWidth = options.optFloat("pixelWidth", 512f)
    // Screen resolution, but the longer side at most 1400 px so the bitmap stays small.
    var rectW = pixelWidth.coerceIn(256f, 1400f)
    if (rectW / aspect > 1400f) rectW = 1400f * aspect
    val rectH = rectW / aspect
    val rendered = StickerFrameRenderer.renderMemeTextImage(item, rectW, rectH)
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
    return result
  }

  /** Renders, encodes and stores a sticker; throws [StickerTooLargeException] when it stays over the limit. */
  fun createAndAddSticker(
    context: Context,
    options: ReadableMap,
    onProgress: ExportProgress,
    cancel: ExportCancel = ExportCancel.current,
  ): WritableMap {
    val targetPackId = if (options.hasKey("targetPackIdentifier") && !options.isNull("targetPackIdentifier")) {
      options.getString("targetPackIdentifier")
    } else {
      null
    }

    val emojis = mutableListOf<String>()
    val emArr: ReadableArray? = options.getArray("emojis")
    if (emArr != null) {
      for (i in 0 until emArr.size()) {
        emArr.getString(i)?.let { emojis.add(it) }
      }
    }

    // Animated exports can take a while: a foreground service keeps them going when the app is left.
    val slow = isSlow(context, options)
    if (slow) StickerExportService.start(context)
    val encoded = try {
      // Usually already built (or being built) since the preview opened ("Weiter").
      PreparedSticker.take(PreparedSticker.keyOf(options), onProgress, cancel)
        ?: encodeSticker(context, options, onProgress)
    } finally {
      if (slow) StickerExportService.stop(context)
    }
    val editorDraftId = options.optString("editorDraftId")
    val outcome = try {
      StickerPackStore.addEncodedSticker(
        context = context,
        stickerBytes = encoded.bytes,
        preview512 = encoded.previewBitmap,
        animated = encoded.animated,
        emojis = emojis,
        preferredPackId = targetPackId,
        replaceFileName = if (options.hasKey("replaceFileName") && !options.isNull("replaceFileName")) {
          options.getString("replaceFileName")
        } else {
          null
        },
        stageCompanion = { packId, fileName ->
          options.optString("projectJson")?.let {
            StickerProjectStore.stageForExport(context, packId, fileName, it, editorDraftId)
          }
        },
        beforeWrite = cancel::check
      )
    } finally {
      if (!encoded.previewBitmap.isRecycled) encoded.previewBitmap.recycle()
    }

    // "Ton": a sound built with buildStickerSound goes with the sticker; a failure keeps the sticker.
    options.optString("soundUri")?.let {
      SoundCalls.attachStickerSound(context, outcome.pack.identifier, outcome.entry.fileName, it)
    }

    if (editorDraftId != null) {
      // A cleanup error must not report a successfully committed sticker as failed.
      runCatching { EditorDraftStore.retire(context, editorDraftId) }
    }

    // WhatsApp is not asked here: the preview first shows the sticker,
    // then "In WhatsApp hinzufügen" calls activatePackInWhatsApp.
    val needsActivation = !WhatsAppWhitelistCheck.isWhitelisted(context, outcome.pack.identifier)

    return Arguments.createMap().apply {
      putString("packIdentifier", outcome.pack.identifier)
      putString("packName", outcome.pack.name)
      putBoolean("animated", outcome.pack.animated)
      putString("stickerFileName", outcome.entry.fileName)
      putString("stickerUri", Uri.fromFile(outcome.stickerFile).toString())
      putInt("sizeBytes", outcome.entry.sizeBytes.toInt())
      putInt("frameCount", encoded.frameCount)
      putBoolean("needsWhatsAppActivation", needsActivation)
      putBoolean("whatsAppPromptLaunched", false)
    }
  }

  /** True for stickers that take a while to make (animated): they run under the export service. */
  private fun isSlow(context: Context, options: ReadableMap): Boolean {
    val kind = options.getString("kind") ?: "static"
    return kind == "gif" ||
      kind == "video" ||
      options.cropStyleSpec().withStyleOptions(context, options).hasTextAnimation
  }

  /** Renders and encodes the sticker described by [options] (no pack involved). */
  fun encodeSticker(
    context: Context,
    options: ReadableMap,
    onProgress: ExportProgress,
  ): WebpStickerEngine.EncodedStickerOutput {
    val source = Uri.parse(options.getString("uri") ?: throw IllegalArgumentException("URI fehlt"))
    val uri = if (source.scheme == "file" && source.path?.let { !File(it).isFile } == true) {
      options.optString("editorDraftId")?.let { EditorDraftStore.pinnedAssetUri(context, it, source) } ?: source
    } else {
      source
    }
    val kind = options.getString("kind") ?: "static"
    val spec = options.cropStyleSpec().withStyleOptions(context, options)
    val trim = options.trimOptions()
    val quality = ExportQuality.fromSetting(OverlayPrefs.getAppValue(context, ExportQuality.KEY))
    return if (kind == "gif" || kind == "video") {
      WebpStickerEngine.createAnimatedSticker(
        context = context,
        uri = uri,
        kind = kind,
        spec = spec,
        trimStartMs = trim.startMs,
        trimEndMs = trim.endMs,
        speedMultiplier = trim.speed,
        playback = trim.playback,
        reverse = trim.reverse,
        edits = trim.edits,
        quality = quality,
        onProgress = onProgress
      )
    } else if (spec.hasTextAnimation) {
      WebpStickerEngine.createAnimatedFromStill(
        context = context,
        uri = uri,
        spec = spec,
        playback = trim.playback,
        reverse = trim.reverse,
        quality = quality,
        onProgress = onProgress
      )
    } else {
      WebpStickerEngine.createStaticSticker(context = context, uri = uri, spec = spec, quality = quality)
    }
  }

  fun renderStickerPreview(
    context: Context,
    options: ReadableMap,
    onProgress: ExportProgress = ExportProgress { _, _, _, _ -> },
  ): WritableMap {
    val uri = Uri.parse(options.getString("uri") ?: throw IllegalArgumentException("URI fehlt"))
    val kind = options.getString("kind") ?: "static"
    val spec = options.cropStyleSpec().withStyleOptions(context, options)
    val trim = options.trimOptions()

    val rendered = WebpStickerEngine.renderPreviewResult(
      context = context,
      uri = uri,
      kind = kind,
      spec = spec,
      trimStartMs = trim.startMs,
      trimEndMs = trim.endMs,
      speedMultiplier = trim.speed,
      playback = trim.playback,
      reverse = trim.reverse,
      edits = trim.edits,
      onProgress = onProgress
    )
    val arr = Arguments.createArray()
    rendered.frameFiles.forEach { arr.pushString(Uri.fromFile(it).toString()) }
    return Arguments.createMap().apply {
      putArray("frames", arr)
      putInt("frameDurationMs", rendered.frameDurationMs)
      putArray("frameDurationsMs", Arguments.createArray().apply { rendered.frameDurationsMs.forEach(::pushInt) })
    }
  }

  /** One loop of the GIF inside [crop] (x, y, width, height from 0 to 1) of a recording. */
  fun detectLoop(context: Context, uriString: String, crop: ReadableMap): WritableMap? {
    val num = { key: String, fallback: Double -> if (crop.hasKey(key)) crop.getDouble(key) else fallback }
    val found = try {
      LoopDetector.detect(
        context,
        Uri.parse(uriString),
        num("x", 0.0).toFloat(),
        num("y", 0.0).toFloat(),
        num("width", 1.0).toFloat(),
        num("height", 1.0).toFloat()
      )
    } catch (_: Exception) {
      null
    } ?: return null
    return Arguments.createMap().apply {
      putDouble("startMs", found.first.toDouble())
      putDouble("endMs", found.second.toDouble())
    }
  }

  /** Crop around a tapped point, or null when nothing stands out there. */
  fun detectCropAtPoint(
    context: Context,
    uriString: String,
    kind: String,
    x: Double,
    y: Double,
    atMs: Double
  ): WritableMap? {
    val found = try {
      SmartCropDetector.detectAtPoint(
        context,
        Uri.parse(uriString),
        kind,
        x.toFloat().coerceIn(0f, 1f),
        y.toFloat().coerceIn(0f, 1f),
        atMs.toLong()
      )
    } catch (_: Exception) {
      null
    } ?: return null
    return Arguments.createMap().apply {
      putDouble("x", found.x.toDouble())
      putDouble("y", found.y.toDouble())
      putDouble("width", found.width.toDouble())
      putDouble("height", found.height.toDouble())
      putBoolean("detectedTikTokSheet", found.detectedTikTokSheet)
      putInt("removedBorderPx", found.removedBorderPx)
    }
  }

  /** Suggested crop; the whole image when detection fails. */
  fun detectSmartCrop(context: Context, uriString: String, kind: String): WritableMap {
    val suggested = try {
      SmartCropDetector.detectForUri(context, Uri.parse(uriString), kind)
    } catch (_: Exception) {
      null
    }
    return Arguments.createMap().apply {
      putDouble("x", suggested?.x?.toDouble() ?: 0.0)
      putDouble("y", suggested?.y?.toDouble() ?: 0.0)
      putDouble("width", suggested?.width?.toDouble() ?: 1.0)
      putDouble("height", suggested?.height?.toDouble() ?: 1.0)
      putBoolean("detectedTikTokSheet", suggested?.detectedTikTokSheet ?: false)
      putInt("removedBorderPx", suggested?.removedBorderPx ?: 0)
    }
  }

  /** Strong straight edges for the free crop, in normalized picture coordinates. */
  fun findCropEdges(context: Context, uri: Uri, kind: String, atMs: Long): WritableMap {
    val bitmap = StillFrame.read(context, uri, kind, atMs)
    val lines = if (bitmap == null) {
      CropEdgeDetector.Lines(emptyList(), emptyList())
    } else {
      try {
        CropEdgeDetector.detect(bitmap.width, bitmap.height, bitmap::getPixel)
      } finally {
        bitmap.recycle()
      }
    }
    return Arguments.createMap().apply {
      putArray("x", Arguments.createArray().apply { lines.x.forEach(::pushDouble) })
      putArray("y", Arguments.createArray().apply { lines.y.forEach(::pushDouble) })
    }
  }

  /** "Freistellen": a PNG of the subject with transparent background. */
  fun segmentSubject(context: Context, uriString: String, options: ReadableMap?): WritableMap {
    val crop = options?.getMap("crop")?.let {
      floatArrayOf(
        it.getDouble("x").toFloat(),
        it.getDouble("y").toFloat(),
        it.getDouble("width").toFloat(),
        it.getDouble("height").toFloat()
      )
    }
    val res = SubjectCutout.create(context, Uri.parse(uriString), crop, options?.optString("accuracy") == "fast")
    return Arguments.createMap().apply {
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
  }

  /** Empty (fully transparent) cut-out for painting the subject in by hand ("Selbst"). */
  fun createBlankCutout(context: Context, uriString: String): WritableMap {
    val res = SubjectCutout.blank(context, Uri.parse(uriString))
    return Arguments.createMap().apply {
      putString("cutoutUri", Uri.fromFile(res.file).toString())
      putInt("width", res.width)
      putInt("height", res.height)
    }
  }

  /** Brush corrections and edge smoothing ("Glätte", `smooth` 0..100) on a cut-out; returns a new PNG each time. */
  fun refineCutout(context: Context, options: ReadableMap): WritableMap {
    val sourceUri = Uri.parse(options.getString("sourceUri") ?: throw IllegalArgumentException("URI fehlt"))
    val basePath =
      Uri.parse(options.getString("baseCutoutUri") ?: throw IllegalArgumentException("Freistellung fehlt")).path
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
            points = FloatArray(pts.size()) { j -> pts.getDouble(j).toFloat() },
            mode = if (m.hasKey("mode")) m.getString("mode") ?: CutoutGeometry.MODE_LINE else CutoutGeometry.MODE_LINE
          )
        )
      }
    }
    val smooth = if (options.hasKey("smooth") && !options.isNull("smooth")) options.getInt("smooth") else 0
    val file = SubjectCutout.refine(context, sourceUri, File(basePath), strokes, smooth)
    return Arguments.createMap().apply { putString("cutoutUri", Uri.fromFile(file).toString()) }
  }

  /** Every frame of the trimmed range for "Trimmen → Frames": [{atMs, uri}]; empty when unreadable. */
  fun getFrameStrip(context: Context, uriString: String, kind: String, startMs: Long, endMs: Long): WritableArray {
    val arr = Arguments.createArray()
    try {
      FrameStrip.read(context, Uri.parse(uriString), kind, startMs, endMs).forEach { f ->
        arr.pushMap(
          Arguments.createMap().apply {
            putDouble("atMs", f.atMs.toDouble())
            putString("uri", Uri.fromFile(f.file).toString())
          }
        )
      }
    } catch (_: Exception) {
      return Arguments.createArray()
    }
    return arr
  }

  /** Filmstrip frames for "Trimmen"; empty when the media cannot be read. */
  fun getTimelineThumbnails(context: Context, uriString: String, kind: String, count: Int): WritableArray {
    val arr = Arguments.createArray()
    try {
      MediaFrames.extractTimelineThumbnails(
        context = context,
        uri = Uri.parse(uriString),
        kind = kind,
        count = count
      ).forEach { arr.pushString(Uri.fromFile(it).toString()) }
    } catch (_: Exception) {
      return Arguments.createArray()
    }
    return arr
  }
}
