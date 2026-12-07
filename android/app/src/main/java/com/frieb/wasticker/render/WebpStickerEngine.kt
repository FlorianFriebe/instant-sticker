package com.frieb.wasticker.render

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.Build
import com.frieb.wasticker.R
import com.frieb.wasticker.media.MediaFrames
import com.frieb.wasticker.media.SubjectCutout
import java.io.ByteArrayOutputStream
import java.io.File

/**
 * Converts cropped images, GIFs, Animated WebPs, and MP4/WebM screen-recordings
 * into WhatsApp-compliant 512x512 WebP stickers:
 * - Static: <= 100 KB (512x512 WebP)
 * - Animated: <= 500 KB, <= 10s (512x512 Animated WebP)
 */
/** Animated sticker stays above WhatsApp's 500 KB even at the strongest preset. */
class StickerTooLargeException(val sizeBytes: Int) : IllegalStateException(
  "Das GIF ist selbst bei maximaler Kompression über 500 KB (${sizeBytes / 1024} KB). Bitte kürze den Zeitraum etwas."
)

object WebpStickerEngine {

  private const val STICKER_SIZE = StickerGeometry.STICKER_SIZE
  private const val MAX_STATIC_BYTES = 98 * 1024
  private const val MAX_ANIMATED_BYTES = 490 * 1024

  data class CropStyleSpec(
    val cropX: Float,
    val cropY: Float,
    val cropWidth: Float,
    val cropHeight: Float,
    val cornerRadiusRatio: Float,
    val borderStyle: String,
    val borderWidthPx: Int,
    /** Used when [borderStyle] is "custom". */
    val borderColor: Int = Color.WHITE,
    /** Meme texts, drawn in order (later ones on top). */
    val texts: List<MemeTextItem> = emptyList(),
    /** Source is a transparent cut-out: no corner clip and no frame border. */
    val cutout: Boolean = false,
    /** With [cutout]: sticker outline around the subject in the border colour. */
    val subjectOutline: Boolean = false,
    /** With [cutout]: colour (ARGB) filled behind the subject, "Freistellen → Hintergrund → Im Sticker". */
    val cutoutBackground: Int? = null,
    /** "Look": colour steps applied to the image (not to frame, lines or texts). */
    val look: List<LookOp> = emptyList(),
    /** "Malen": lines over the image, under the texts. */
    val strokes: List<PaintStroke> = emptyList()
  ) {
    /** A text moves ("Text → Effekt"): a photo then becomes an animated sticker. */
    val hasTextAnimation: Boolean get() = texts.any { TextAnimation.isAnimated(it.style.anim) }
  }

  data class EncodedStickerOutput(
    val bytes: ByteArray,
    val previewBitmap: Bitmap,
    val animated: Boolean,
    val frameCount: Int
  )

  data class PreviewRenderResult(
    val frameFiles: List<File>,
    val frameDurationMs: Int
  )

  fun renderPreviewResult(
    context: Context,
    uri: Uri,
    kind: String,
    spec: CropStyleSpec,
    trimStartMs: Long,
    trimEndMs: Long,
    speedMultiplier: Float = 1.0f,
    playback: String? = null,
    onProgress: ExportProgress = ExportProgress { _, _, _, _ -> }
  ): PreviewRenderResult {
    val previewDir = File(context.cacheDir, "sticker_preview_frames").apply {
      if (exists()) listFiles()?.forEach { it.delete() } else mkdirs()
    }
    val stamp = System.currentTimeMillis()

    if (kind != "video" && kind != "gif" && spec.hasTextAnimation) {
      val src = MediaFrames.decodeOrientedBitmap(context, uri)
        ?: throw IllegalArgumentException("Vorschau konnte nicht geladen werden.")
      val files = try {
        (0 until TextAnimation.STILL_FRAMES).map { i ->
          val progress = i.toFloat() / TextAnimation.STILL_FRAMES
          val frame = StickerFrameRenderer.renderCroppedStickerFrame(src, spec, progress)
          writePreviewFrame(frame, File(previewDir, "p_${stamp}_$i.webp"))
        }
      } finally {
        if (!src.isRecycled) src.recycle()
      }
      return PreviewRenderResult(StickerGeometry.playbackFrames(files, playback), TextAnimation.STILL_FRAME_MS)
    }

    if (kind != "video" && kind != "gif") {
      val src = MediaFrames.decodeOrientedBitmap(context, uri)
        ?: throw IllegalArgumentException("Vorschau konnte nicht geladen werden.")
      val rendered = try {
        StickerFrameRenderer.renderCroppedStickerFrame(src, spec)
      } finally {
        if (!src.isRecycled) src.recycle()
      }
      val outFile = File(previewDir, "p_${stamp}_0.png")
      outFile.outputStream().use { rendered.compress(Bitmap.CompressFormat.PNG, 92, it) }
      rendered.recycle()
      return PreviewRenderResult(listOf(outFile), 0)
    }

    val safeSpeed = StickerGeometry.clampSpeed(speedMultiplier)
    val maxPreviewFrames = 24
    val sourceFrames: List<Pair<Bitmap, Int>> = if (kind == "gif") {
      val rawBytes = MediaFrames.openInputBytes(context, uri)
      val decoded = when {
        rawBytes != null && isGifHeader(rawBytes) ->
          MediaFrames.extractGifFrames(rawBytes, trimStartMs, trimEndMs)
        rawBytes != null && WebpAnimMuxer.isAnimatedWebp(rawBytes) ->
          MediaFrames.extractAnimatedWebpFrames(rawBytes, trimStartMs, trimEndMs)
        else -> emptyList()
      }
      val kept = StickerGeometry.subsampleFrames(decoded, maxPreviewFrames)
      val keptSet = kept.map { it.first }.toSet()
      decoded.forEach { (b, _) -> if (b !in keptSet && !b.isRecycled) b.recycle() }
      kept
    } else {
      MediaFrames.extractVideoFrames(
        context,
        uri,
        trimStartMs,
        trimEndMs,
        maxFramesCap = maxPreviewFrames,
        maxDecodeDim = 540
      )
    }

    if (sourceFrames.isEmpty()) {
      throw IllegalArgumentException("Vorschau konnte nicht geladen werden.")
    }
    // "Freistellen" on a video or GIF: each frame is cut out on its own.
    val frames = if (spec.cutout) {
      SubjectCutout.cutFrames(sourceFrames) { done, total ->
        onProgress.report(ExportProgress.readFraction(done, total), "cutout", done, total)
      }
    } else {
      sourceFrames
    }

    val perFrameMs = StickerGeometry.previewFrameDurationMs(frames.map { it.second }, safeSpeed)

    val outFiles = ArrayList<File>(frames.size)
    try {
      frames.forEachIndexed { idx, (srcBmp, _) ->
        val progress = idx.toFloat() / frames.size
        val full512 = StickerFrameRenderer.renderCroppedStickerFrame(srcBmp, spec, progress)
        outFiles.add(writePreviewFrame(full512, File(previewDir, "p_${stamp}_$idx.webp")))
      }
    } finally {
      frames.forEach { (bmp, _) -> if (!bmp.isRecycled) bmp.recycle() }
    }

    return PreviewRenderResult(StickerGeometry.playbackFrames(outFiles, playback), perFrameMs)
  }

  /** Small WebP of a rendered frame for the preview sheet; recycles [full512]. */
  private fun writePreviewFrame(full512: Bitmap, file: File): File {
    val previewBmp = Bitmap.createScaledBitmap(full512, 280, 280, true)
    if (previewBmp !== full512 && !full512.isRecycled) full512.recycle()
    val format = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      Bitmap.CompressFormat.WEBP_LOSSY
    } else {
      @Suppress("DEPRECATION")
      Bitmap.CompressFormat.WEBP
    }
    file.outputStream().use { previewBmp.compress(format, 80, it) }
    if (!previewBmp.isRecycled) previewBmp.recycle()
    return file
  }

  /** A photo whose text moves: the same picture, rendered once per moment of the loop. */
  fun createAnimatedFromStill(
    context: Context,
    uri: Uri,
    spec: CropStyleSpec,
    playback: String? = null,
    onProgress: ExportProgress = ExportProgress { _, _, _, _ -> }
  ): EncodedStickerOutput {
    val decoded = MediaFrames.decodeOrientedBitmap(context, uri)
      ?: throw IllegalArgumentException("Bild konnte nicht geladen werden.")
    val count = TextAnimation.STILL_FRAMES
    val frames = try {
      (0 until count).map { i ->
        val frame = StickerFrameRenderer.renderCroppedStickerFrame(decoded, spec, i.toFloat() / count)
        onProgress.report(ExportProgress.cropFraction(i + 1, count), "crop", i + 1, count)
        frame to TextAnimation.STILL_FRAME_MS
      }
    } finally {
      if (!decoded.isRecycled) decoded.recycle()
    }
    return encodeAnimated(frames, playback, onProgress)
  }

  fun createStaticSticker(
    context: Context,
    uri: Uri,
    spec: CropStyleSpec
  ): EncodedStickerOutput {
    val decoded = MediaFrames.decodeOrientedBitmap(context, uri)
      ?: throw IllegalArgumentException("Bild konnte nicht geladen werden.")

    val rendered = try {
      StickerFrameRenderer.renderCroppedStickerFrame(decoded, spec)
    } finally {
      if (!decoded.isRecycled) decoded.recycle()
    }

    val qualities = intArrayOf(92, 82, 72, 62, 50, 40, 30, 20)
    var bestBytes: ByteArray? = null
    for (q in qualities) {
      val candidate = compressSingleWebp(rendered, q)
      bestBytes = candidate
      if (candidate.size <= MAX_STATIC_BYTES) {
        break
      }
    }

    val finalBytes = bestBytes ?: throw IllegalStateException("WebP-Komprimierung fehlgeschlagen.")
    return EncodedStickerOutput(
      bytes = finalBytes,
      previewBitmap = rendered,
      animated = false,
      frameCount = 1
    )
  }

  fun createAnimatedSticker(
    context: Context,
    uri: Uri,
    kind: String,
    spec: CropStyleSpec,
    trimStartMs: Long,
    trimEndMs: Long,
    speedMultiplier: Float = 1.0f,
    playback: String? = null,
    onProgress: ExportProgress = ExportProgress { _, _, _, _ -> }
  ): EncodedStickerOutput {
    val safeSpeed = StickerGeometry.clampSpeed(speedMultiplier)
    onProgress.report(0f, "read", 0, 0)
    val onRead = { done: Int, total: Int ->
      onProgress.report(ExportProgress.readFraction(done, total), "read", done, total)
    }
    val rawBytes = if (kind == "gif") {
      context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
    } else {
      null
    }

    val sourceFrames: List<Pair<Bitmap, Int>> = when {
      rawBytes != null && isGifHeader(rawBytes) ->
        MediaFrames.extractGifFrames(rawBytes, trimStartMs, trimEndMs, onRead)
      rawBytes != null && WebpAnimMuxer.isAnimatedWebp(rawBytes) ->
        MediaFrames.extractAnimatedWebpFrames(rawBytes, trimStartMs, trimEndMs)
      else ->
        MediaFrames.extractVideoFrames(context, uri, trimStartMs, trimEndMs, onRead = onRead)
    }

    if (sourceFrames.isEmpty()) {
      throw IllegalArgumentException("Keine animierten Frames im gewählten Zeitraum gefunden.")
    }

    // "Freistellen" on a video or GIF: each frame is cut out on its own (part of "read").
    val cutFrames = if (spec.cutout) {
      SubjectCutout.cutFrames(sourceFrames) { done, total ->
        onProgress.report(ExportProgress.readFraction(done, total), "cutout", done, total)
      }
    } else {
      sourceFrames
    }

    // Apply playback speed multiplier cleanly to frame durations
    val speedAdjusted = cutFrames.map { (bmp, dur) ->
      bmp to StickerGeometry.speedAdjustedDurationMs(dur, safeSpeed)
    }

    // Ensure at least 2 frames so WhatsApp always treats it as animated
    val normalizedSource = if (speedAdjusted.size == 1) {
      val first = speedAdjusted[0]
      val clone = first.first.copy(Bitmap.Config.ARGB_8888, false)
      listOf(first.first to 200, clone to 200)
    } else {
      speedAdjusted
    }

    // Render all extracted frames to 512x512 cropped sticker bitmaps
    val stickerFrames: List<Pair<Bitmap, Int>> = try {
      normalizedSource.mapIndexed { i, (bmp, dur) ->
        val progress = i.toFloat() / normalizedSource.size
        val frame = StickerFrameRenderer.renderCroppedStickerFrame(bmp, spec, progress) to dur
        onProgress.report(
          ExportProgress.cropFraction(i + 1, normalizedSource.size),
          "crop",
          i + 1,
          normalizedSource.size
        )
        frame
      }
    } finally {
      normalizedSource.forEach { (bmp, _) ->
        if (!bmp.isRecycled) bmp.recycle()
      }
    }

    return encodeAnimated(stickerFrames, playback, onProgress)
  }

  /** Encodes rendered 512×512 frames as animated WebP under WhatsApp's limit; recycles them. */
  private fun encodeAnimated(
    stickerFrames: List<Pair<Bitmap, Int>>,
    playback: String?,
    onProgress: ExportProgress
  ): EncodedStickerOutput {
    val previewCopy = stickerFrames.first().first.copy(Bitmap.Config.ARGB_8888, false)

    // Frames that look the same (GIF pauses, a recording repeating GIF frames) become one longer
    // frame: same look, fewer bytes, so more real motion fits under the limit.
    val samples = HashMap<Bitmap, IntArray>()
    val (merged, _) = StickerGeometry.mergeDuplicateFrames(stickerFrames) { a, b ->
      StickerGeometry.samplesNearlyEqual(
        samples.getOrPut(a) { sampleGrid(a) },
        samples.getOrPut(b) { sampleGrid(b) }
      )
    }

    // "Hin und her" repeats the rendered bitmaps backwards; "Einmal" stops after one run.
    val played = StickerGeometry.playbackFrames(merged, playback)
    val loopCount = StickerGeometry.loopCountFor(playback)
    // "Smooth before sharp": quality drops first, frames only as long as it stays fluid.
    val presets = StickerGeometry.animPresets(played.sumOf { it.second })
    var chosenBytes: ByteArray? = null
    var chosenCount = played.size

    try {
      for ((attempt, preset) in presets.withIndex()) {
        val subsampled = StickerGeometry.subsampleFrames(played, preset.maxFrames)
        val phase = if (attempt == 0) "encode" else "shrink"
        val payloads = subsampled.mapIndexed { i, (bmp, durMs) ->
          val single = compressSingleWebp(bmp, preset.quality)
          onProgress.report(
            ExportProgress.encodeFraction(attempt, i + 1, subsampled.size),
            phase,
            i + 1,
            subsampled.size
          )
          WebpAnimMuxer.extractFrameSubChunks(single, durMs)
        }
        val muxed = WebpAnimMuxer.muxAnimatedWebp(payloads, STICKER_SIZE, STICKER_SIZE, loopCount)
        chosenBytes = muxed
        chosenCount = payloads.size
        if (muxed.size <= MAX_ANIMATED_BYTES) {
          break
        }
      }
    } finally {
      stickerFrames.forEach { (bmp, _) ->
        if (!bmp.isRecycled) bmp.recycle()
      }
    }

    val finalBytes = chosenBytes
      ?: throw IllegalStateException("Animierter Sticker konnte nicht kodiert werden.")
    if (finalBytes.size > 500 * 1024) {
      throw StickerTooLargeException(finalBytes.size)
    }

    return EncodedStickerOutput(
      bytes = finalBytes,
      previewBitmap = previewCopy,
      animated = true,
      frameCount = chosenCount
    )
  }

  /** 48×48 pixels spread over [bitmap] (every ~10 px), to tell whether two frames look alike. */
  private fun sampleGrid(bitmap: Bitmap): IntArray {
    val n = 48
    val out = IntArray(n * n)
    for (gy in 0 until n) {
      val y = ((gy + 0.5f) * bitmap.height / n).toInt().coerceIn(0, bitmap.height - 1)
      for (gx in 0 until n) {
        val x = ((gx + 0.5f) * bitmap.width / n).toInt().coerceIn(0, bitmap.width - 1)
        out[gy * n + gx] = bitmap.getPixel(x, y)
      }
    }
    return out
  }

  fun compressSingleWebp(bitmap: Bitmap, quality: Int): ByteArray {
    val out = ByteArrayOutputStream(32 * 1024)
    val q = quality.coerceIn(1, 100)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      bitmap.compress(Bitmap.CompressFormat.WEBP_LOSSY, q, out)
    } else {
      @Suppress("DEPRECATION")
      bitmap.compress(Bitmap.CompressFormat.WEBP, q, out)
    }
    return out.toByteArray()
  }

  fun isGifHeader(bytes: ByteArray): Boolean = StickerGeometry.isGifHeader(bytes)
}
