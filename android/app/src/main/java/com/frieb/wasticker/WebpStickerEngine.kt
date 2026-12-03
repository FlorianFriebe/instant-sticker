package com.frieb.wasticker

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffColorFilter
import android.graphics.Rect
import android.graphics.RectF
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import androidx.exifinterface.media.ExifInterface
import com.bumptech.glide.gifdecoder.GifDecoder
import com.bumptech.glide.gifdecoder.StandardGifDecoder
import java.io.ByteArrayOutputStream
import java.io.File
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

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
  private const val MAX_DURATION_MS = 10_000L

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
    val subjectOutline: Boolean = false
  )

  data class EncodedStickerOutput(
    val bytes: ByteArray,
    val previewBitmap: Bitmap,
    val animated: Boolean,
    val frameCount: Int
  )

  private class SimpleGifBitmapProvider : GifDecoder.BitmapProvider {
    override fun obtain(width: Int, height: Int, config: Bitmap.Config): Bitmap =
      Bitmap.createBitmap(width, height, config)

    override fun release(bitmap: Bitmap) {
      if (!bitmap.isRecycled) bitmap.recycle()
    }

    override fun obtainByteArray(size: Int): ByteArray = ByteArray(size)
    override fun release(bytes: ByteArray) {}
    override fun obtainIntArray(size: Int): IntArray = IntArray(size)
    override fun release(array: IntArray) {}
  }

  /**
   * Renders one cropped source frame onto a transparent 512x512 ARGB_8888 canvas,
   * preserving non-square aspect ratio, applying rounded corners & optional border.
   */
  fun renderCroppedStickerFrame(source: Bitmap, spec: CropStyleSpec): Bitmap {
    val outlineRadius =
      if (spec.cutout && spec.subjectOutline) CutoutGeometry.outlineRadius(spec.borderWidthPx) else 0f
    val layout = if (spec.cutout) {
      // Reserve the outline's room the same way a frame border would.
      StickerGeometry.computeLayout(
        srcWidth = source.width,
        srcHeight = source.height,
        cropX = spec.cropX,
        cropY = spec.cropY,
        cropWidth = spec.cropWidth,
        cropHeight = spec.cropHeight,
        cornerRadiusRatio = 0f,
        borderStyle = if (outlineRadius > 0f) "outline" else "none",
        borderWidthPx = (outlineRadius * 2f).roundToInt()
      ).copy(cornerRadius = 0f, hasBorder = false)
    } else StickerGeometry.computeLayout(
      srcWidth = source.width,
      srcHeight = source.height,
      cropX = spec.cropX,
      cropY = spec.cropY,
      cropWidth = spec.cropWidth,
      cropHeight = spec.cropHeight,
      cornerRadiusRatio = spec.cornerRadiusRatio,
      borderStyle = spec.borderStyle,
      borderWidthPx = spec.borderWidthPx
    )
    val dstRect = RectF(
      layout.dstLeft,
      layout.dstTop,
      layout.dstLeft + layout.dstWidth,
      layout.dstTop + layout.dstHeight
    )
    val radius = layout.cornerRadius
    val hasBorder = layout.hasBorder
    val strokeW = layout.borderStrokeWidth

    val out = Bitmap.createBitmap(STICKER_SIZE, STICKER_SIZE, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(out)
    canvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)

    val imgPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    val srcRect = Rect(layout.srcLeft, layout.srcTop, layout.srcRight, layout.srcBottom)

    if (outlineRadius > 0f) {
      val outlinePaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply {
        colorFilter = PorterDuffColorFilter(stickerBorderColor(spec), PorterDuff.Mode.SRC_IN)
      }
      val shifted = RectF()
      for ((dx, dy) in CutoutGeometry.outlineOffsets(outlineRadius)) {
        shifted.set(dstRect)
        shifted.offset(dx, dy)
        canvas.drawBitmap(source, srcRect, shifted, outlinePaint)
      }
    }

    val clipSave = canvas.save()
    if (radius > 0.5f) {
      val clipPath = Path().apply {
        addRoundRect(dstRect, radius, radius, Path.Direction.CW)
      }
      canvas.clipPath(clipPath)
    }
    canvas.drawBitmap(source, srcRect, dstRect, imgPaint)
    canvas.restoreToCount(clipSave)

    if (hasBorder) {
      val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = strokeW
        color = stickerBorderColor(spec)
      }
      if (radius > 0.5f) {
        canvas.drawRoundRect(dstRect, radius, radius, borderPaint)
      } else {
        canvas.drawRect(dstRect, borderPaint)
      }
    }

    // Meme texts, each in its own box with its own look.
    for (item in spec.texts) drawMemeText(canvas, dstRect, item)

    return out
  }

  private fun stickerBorderColor(spec: CropStyleSpec): Int = when (spec.borderStyle) {
    "black" -> Color.rgb(18, 18, 18)
    "custom" -> spec.borderColor
    else -> Color.WHITE
  }

  private fun memePaint(style: MemeTextStyle, size: Float): Paint =
    Paint(Paint.ANTI_ALIAS_FLAG).apply {
      textSize = size
      textAlign = Paint.Align.CENTER
      typeface = StickerFonts.typeface(style)
      // The bundled fonts have no bold file, and Typeface.BOLD on them does not embolden.
      isFakeBoldText = style.bold
      isUnderlineText = style.underline
      isStrikeThruText = style.strike
    }

  /**
   * Size and lines of [item] in a sticker image of [rectW]×[rectH] px: wrapped at the box width
   * and as large as the box allows. The editor preview asks for the same layout.
   */
  fun layoutMemeText(item: MemeTextItem, rectW: Float, rectH: Float): StickerGeometry.TextFit {
    val text = item.style.displayText(item.text.trim())
    val layout = item.layoutSize()
    val paint = memePaint(item.style, 100f)
    return StickerGeometry.fitText(text, rectW * layout.w, rectH * layout.h) { line, size ->
      paint.textSize = size
      paint.measureText(line) + item.style.strokeWidth(size, rectW, rectH)
    }
  }

  private fun drawMemeText(canvas: Canvas, rect: RectF, item: MemeTextItem) {
    if (item.text.isBlank()) return
    val box = item.box.clamped()
    val fit = layoutMemeText(item, rect.width(), rect.height())
    val centerX = rect.left + rect.width() * box.x
    val centerY = rect.top + rect.height() * box.y
    val scale = item.stretchScale()
    canvas.save()
    canvas.rotate(item.rotation, centerX, centerY)
    canvas.scale(scale.w, scale.h, centerX, centerY)
    drawMemeLines(canvas, item.style, fit, centerX, centerY, rect.width(), rect.height())
    canvas.restore()
  }

  /** Draws laid-out meme text lines centred on ([centerX], [centerY]). */
  private fun drawMemeLines(
    canvas: Canvas,
    style: MemeTextStyle,
    fit: StickerGeometry.TextFit,
    centerX: Float,
    centerY: Float,
    rectW: Float,
    rectH: Float
  ) {
    val size = fit.size
    val fillPaint = memePaint(style, size).apply { color = style.color }
    val stroke = style.strokeWidth(size, rectW, rectH)
    val strokePaint = if (stroke > 0f) {
      memePaint(style, size).apply {
        color = style.outlineColor
        this.style = Paint.Style.STROKE
        strokeWidth = stroke
        strokeJoin = Paint.Join.ROUND
      }
    } else null

    val lineHeight = size * MemeTextBox.LINE_HEIGHT
    var y = MemeTextBox.firstBaseline(
      centerY = centerY,
      lineCount = fit.lines.size,
      textSize = size,
      lineHeight = lineHeight
    )
    for (line in fit.lines) {
      strokePaint?.let { canvas.drawText(line, centerX, y, it) }
      canvas.drawText(line, centerX, y, fillPaint)
      y += lineHeight
    }
  }

  /** Meme text drawn on its own: [bitmap] is the box plus [pad] px on every side. */
  class MemeTextImage(val bitmap: Bitmap, val fit: StickerGeometry.TextFit, val pad: Float)

  /**
   * Renders [item] exactly as the export does, for the editor preview, in a sticker image of
   * [rectW]×[rectH] px. The padding leaves room for outlines and words wider than the box.
   */
  fun renderMemeTextImage(item: MemeTextItem, rectW: Float, rectH: Float): MemeTextImage {
    val box = item.box.clamped()
    val boxW = rectW * box.w
    val boxH = rectH * box.h
    val fit = layoutMemeText(item, rectW, rectH)
    val scale = item.stretchScale()
    var pad = max(fit.size * max(scale.w, scale.h), 0.25f * max(boxW, boxH))
    // Large boxes: keep the bitmap within 4096 px by shrinking the margin, not the text.
    pad = pad.coerceAtMost(max(0f, (4096f - max(boxW, boxH)) / 2f))
    val w = (boxW + 2f * pad).roundToInt().coerceIn(1, 4096)
    val h = (boxH + 2f * pad).roundToInt().coerceIn(1, 4096)
    val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    if (item.text.isNotBlank()) {
      val canvas = Canvas(bitmap)
      canvas.scale(scale.w, scale.h, w / 2f, h / 2f)
      drawMemeLines(canvas, item.style, fit, w / 2f, h / 2f, rectW, rectH)
    }
    return MemeTextImage(bitmap, fit, pad)
  }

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
    playback: String? = null
  ): PreviewRenderResult {
    val previewDir = File(context.cacheDir, "sticker_preview_frames").apply {
      if (exists()) listFiles()?.forEach { it.delete() } else mkdirs()
    }
    val stamp = System.currentTimeMillis()

    if (kind != "video" && kind != "gif") {
      val src = decodeOrientedBitmap(context, uri)
        ?: throw IllegalArgumentException("Vorschau konnte nicht geladen werden.")
      val rendered = try {
        renderCroppedStickerFrame(src, spec)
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
      val rawBytes = openInputBytes(context, uri)
      val decoded = when {
        rawBytes != null && isGifHeader(rawBytes) ->
          extractGifFrames(rawBytes, trimStartMs, trimEndMs)
        rawBytes != null && WebpAnimMuxer.isAnimatedWebp(rawBytes) ->
          extractAnimatedWebpFrames(rawBytes, trimStartMs, trimEndMs)
        else -> emptyList()
      }
      val kept = StickerGeometry.subsampleFrames(decoded, maxPreviewFrames)
      val keptSet = kept.map { it.first }.toSet()
      decoded.forEach { (b, _) -> if (b !in keptSet && !b.isRecycled) b.recycle() }
      kept
    } else {
      extractVideoFrames(context, uri, trimStartMs, trimEndMs, maxFramesCap = maxPreviewFrames, maxDecodeDim = 540)
    }

    if (sourceFrames.isEmpty()) {
      throw IllegalArgumentException("Vorschau konnte nicht geladen werden.")
    }

    val perFrameMs = StickerGeometry.previewFrameDurationMs(sourceFrames.map { it.second }, safeSpeed)

    val outFiles = ArrayList<File>(sourceFrames.size)
    try {
      sourceFrames.forEachIndexed { idx, (srcBmp, _) ->
        val full512 = renderCroppedStickerFrame(srcBmp, spec)
        val previewBmp = Bitmap.createScaledBitmap(full512, 280, 280, true)
        if (previewBmp !== full512 && !full512.isRecycled) full512.recycle()
        val f = File(previewDir, "p_${stamp}_$idx.webp")
        val format = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
          Bitmap.CompressFormat.WEBP_LOSSY
        } else {
          @Suppress("DEPRECATION")
          Bitmap.CompressFormat.WEBP
        }
        f.outputStream().use { previewBmp.compress(format, 80, it) }
        if (!previewBmp.isRecycled) previewBmp.recycle()
        outFiles.add(f)
      }
    } finally {
      sourceFrames.forEach { (bmp, _) -> if (!bmp.isRecycled) bmp.recycle() }
    }

    return PreviewRenderResult(StickerGeometry.playbackFrames(outFiles, playback), perFrameMs)
  }

  fun extractTimelineThumbnails(
    context: Context,
    uri: Uri,
    kind: String,
    count: Int = 8
  ): List<File> {
    val safeCount = count.coerceIn(4, 12)
    val thumbDir = File(context.cacheDir, "trim_thumbs").apply {
      if (exists()) listFiles()?.forEach { it.delete() } else mkdirs()
    }
    val stamp = System.currentTimeMillis()
    val outFiles = ArrayList<File>(safeCount)

    if (kind == "gif") {
      val rawBytes = openInputBytes(context, uri) ?: return emptyList()
      val allFrames = when {
        isGifHeader(rawBytes) -> extractGifFrames(rawBytes, 0L, 60_000L)
        WebpAnimMuxer.isAnimatedWebp(rawBytes) -> extractAnimatedWebpFrames(rawBytes, 0L, 60_000L)
        else -> emptyList()
      }
      if (allFrames.isEmpty()) return emptyList()
      try {
        for (i in 0 until safeCount) {
          val idx = StickerGeometry.thumbnailFrameIndex(i, safeCount, allFrames.size)
          val bmp = allFrames[idx].first
          val scaled = scaleThumb(bmp, 120)
          val f = File(thumbDir, "t_${stamp}_$i.jpg")
          f.outputStream().use { scaled.compress(Bitmap.CompressFormat.JPEG, 72, it) }
          if (scaled !== bmp && !scaled.isRecycled) scaled.recycle()
          outFiles.add(f)
        }
      } finally {
        allFrames.forEach { (b, _) -> if (!b.isRecycled) b.recycle() }
      }
      return outFiles
    }

    val retriever = MediaMetadataRetriever()
    try {
      if (uri.scheme == "file" && uri.path != null) {
        retriever.setDataSource(uri.path)
      } else {
        retriever.setDataSource(context, uri)
      }
      val totalDurMs = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)
        ?.toLongOrNull()
        ?.coerceAtLeast(300L) ?: 4000L

      for (i in 0 until safeCount) {
        val ratio = if (safeCount > 1) i.toFloat() / (safeCount - 1).toFloat() else 0f
        val timeUs = (ratio * (totalDurMs - 50L).coerceAtLeast(0L)).toLong() * 1000L
        val bmp = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
          retriever.getScaledFrameAtTime(
            timeUs,
            MediaMetadataRetriever.OPTION_CLOSEST_SYNC,
            140,
            140
          ) ?: retriever.getScaledFrameAtTime(timeUs, MediaMetadataRetriever.OPTION_CLOSEST, 140, 140)
        } else {
          retriever.getFrameAtTime(timeUs, MediaMetadataRetriever.OPTION_CLOSEST_SYNC)
        }
        if (bmp != null) {
          val scaled = scaleThumb(bmp, 120)
          val f = File(thumbDir, "t_${stamp}_$i.jpg")
          f.outputStream().use { scaled.compress(Bitmap.CompressFormat.JPEG, 72, it) }
          if (scaled !== bmp && !scaled.isRecycled) scaled.recycle()
          if (!bmp.isRecycled) bmp.recycle()
          outFiles.add(f)
        }
      }
    } catch (_: Exception) {
    } finally {
      try { retriever.release() } catch (_: Exception) {}
    }
    return outFiles
  }

  private fun scaleThumb(src: Bitmap, maxDim: Int): Bitmap {
    val w = src.width.coerceAtLeast(1)
    val h = src.height.coerceAtLeast(1)
    val m = max(w, h)
    if (m <= maxDim) return src
    val s = maxDim.toFloat() / m.toFloat()
    return Bitmap.createScaledBitmap(
      src,
      (w * s).roundToInt().coerceAtLeast(16),
      (h * s).roundToInt().coerceAtLeast(16),
      true
    )
  }

  private fun openInputBytes(context: Context, uri: Uri): ByteArray? {
    return try {
      if (uri.scheme == "file" && uri.path != null) {
        File(uri.path!!).readBytes()
      } else {
        context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
      }
    } catch (_: Exception) {
      null
    }
  }

  fun createStaticSticker(
    context: Context,
    uri: Uri,
    spec: CropStyleSpec
  ): EncodedStickerOutput {
    val decoded = decodeOrientedBitmap(context, uri)
      ?: throw IllegalArgumentException("Bild konnte nicht geladen werden.")

    val rendered = try {
      renderCroppedStickerFrame(decoded, spec)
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
    } else null

    val sourceFrames: List<Pair<Bitmap, Int>> = when {
      rawBytes != null && isGifHeader(rawBytes) ->
        extractGifFrames(rawBytes, trimStartMs, trimEndMs, onRead)
      rawBytes != null && WebpAnimMuxer.isAnimatedWebp(rawBytes) ->
        extractAnimatedWebpFrames(rawBytes, trimStartMs, trimEndMs)
      else ->
        extractVideoFrames(context, uri, trimStartMs, trimEndMs, onRead = onRead)
    }

    if (sourceFrames.isEmpty()) {
      throw IllegalArgumentException("Keine animierten Frames im gewählten Zeitraum gefunden.")
    }

    // Apply playback speed multiplier cleanly to frame durations
    val speedAdjusted = sourceFrames.map { (bmp, dur) ->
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
        val frame = renderCroppedStickerFrame(bmp, spec) to dur
        onProgress.report(ExportProgress.cropFraction(i + 1, normalizedSource.size), "crop", i + 1, normalizedSource.size)
        frame
      }
    } finally {
      normalizedSource.forEach { (bmp, _) ->
        if (!bmp.isRecycled) bmp.recycle()
      }
    }

    val previewCopy = stickerFrames.first().first.copy(Bitmap.Config.ARGB_8888, false)

    // Iterative FPS + WebP quality presets to guarantee <= 490 KB
    data class AnimPreset(val maxFrames: Int, val quality: Int)
    val presets = listOf(
      AnimPreset(maxFrames = 65, quality = 74),
      AnimPreset(maxFrames = 48, quality = 60),
      AnimPreset(maxFrames = 36, quality = 48),
      AnimPreset(maxFrames = 26, quality = 36),
      AnimPreset(maxFrames = 18, quality = 26),
      AnimPreset(maxFrames = 12, quality = 18)
    )

    // "Hin und her" repeats the rendered bitmaps backwards; "Einmal" stops after one run.
    val played = StickerGeometry.playbackFrames(stickerFrames, playback)
    val loopCount = StickerGeometry.loopCountFor(playback)
    var chosenBytes: ByteArray? = null
    var chosenCount = played.size

    try {
      for ((attempt, preset) in presets.withIndex()) {
        val subsampled = StickerGeometry.subsampleFrames(played, preset.maxFrames)
        val phase = if (attempt == 0) "encode" else "shrink"
        val payloads = subsampled.mapIndexed { i, (bmp, durMs) ->
          val single = compressSingleWebp(bmp, preset.quality)
          onProgress.report(ExportProgress.encodeFraction(attempt, i + 1, subsampled.size), phase, i + 1, subsampled.size)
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

  private fun extractGifFrames(
    gifBytes: ByteArray,
    trimStartMs: Long,
    trimEndMs: Long,
    onRead: (done: Int, total: Int) -> Unit = { _, _ -> }
  ): List<Pair<Bitmap, Int>> {
    val decoder = StandardGifDecoder(SimpleGifBitmapProvider())
    decoder.read(gifBytes)
    val totalCount = decoder.frameCount
    if (totalCount <= 0) return emptyList()

    val start = max(0L, trimStartMs)
    val effectiveEnd = if (trimEndMs > start) {
      min(trimEndMs, start + MAX_DURATION_MS)
    } else {
      start + MAX_DURATION_MS
    }

    val collected = mutableListOf<Pair<Bitmap, Int>>()
    var elapsedMs = 0L

    for (i in 0 until totalCount) {
      onRead(i + 1, totalCount)
      decoder.advance()
      val rawDelay = decoder.nextDelay
      val delay = if (rawDelay < 20) 80 else rawDelay
      val frameEnd = elapsedMs + delay
      if (frameEnd > start && elapsedMs < effectiveEnd) {
        val frameBmp = decoder.nextFrame
        if (frameBmp != null) {
          val copy = frameBmp.copy(Bitmap.Config.ARGB_8888, false)
          collected.add(copy to delay)
        }
      }
      elapsedMs = frameEnd
      if (elapsedMs >= effectiveEnd && collected.size >= 2) break
    }

    decoder.clear()
    // Cap raw frame count in memory to 70 frames
    if (collected.size > 70) {
      val kept = StickerGeometry.subsampleFrames(collected, 65)
      val keptSet = kept.map { it.first }.toSet()
      collected.forEach { (b, _) ->
        if (b !in keptSet && !b.isRecycled) b.recycle()
      }
      return kept
    }
    return collected
  }

  private fun extractAnimatedWebpFrames(
    webpBytes: ByteArray,
    trimStartMs: Long,
    trimEndMs: Long
  ): List<Pair<Bitmap, Int>> {
    val all = WebpAnimMuxer.decodeAnimatedWebpFrames(webpBytes)
    if (all.isEmpty()) return emptyList()
    val start = max(0L, trimStartMs)
    val effectiveEnd = if (trimEndMs > start) {
      min(trimEndMs, start + MAX_DURATION_MS)
    } else {
      start + MAX_DURATION_MS
    }

    val out = mutableListOf<Pair<Bitmap, Int>>()
    var elapsed = 0L
    for (f in all) {
      val nextElapsed = elapsed + f.durationMs
      if (nextElapsed > start && elapsed < effectiveEnd) {
        out.add(f.bitmap to f.durationMs)
      } else {
        if (!f.bitmap.isRecycled) f.bitmap.recycle()
      }
      elapsed = nextElapsed
    }
    if (out.isEmpty() && all.isNotEmpty()) {
      // Fallback: decode again first frame if trim missed
      val rerun = WebpAnimMuxer.decodeAnimatedWebpFrames(webpBytes)
      return rerun.map { it.bitmap to it.durationMs }
    }
    return out
  }

  private fun extractVideoFrames(
    context: Context,
    uri: Uri,
    trimStartMs: Long,
    trimEndMs: Long,
    maxFramesCap: Int = 60,
    maxDecodeDim: Int = 960,
    onRead: (done: Int, total: Int) -> Unit = { _, _ -> }
  ): List<Pair<Bitmap, Int>> {
    val retriever = MediaMetadataRetriever()
    try {
      if (uri.scheme == "file" && uri.path != null) {
        retriever.setDataSource(uri.path)
      } else {
        retriever.setDataSource(context, uri)
      }
      val durStr = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)
      val totalDurMs = durStr?.toLongOrNull() ?: 4000L

      val startMs = trimStartMs.coerceIn(0L, max(0L, totalDurMs - 200L))
      val rawEnd = if (trimEndMs > startMs + 150L) trimEndMs else totalDurMs
      val endMs = min(totalDurMs, min(rawEnd, startMs + MAX_DURATION_MS))
      val clipDurationMs = (endMs - startMs).coerceAtLeast(300L)

      val targetFps = when {
        clipDurationMs <= 3500L -> 14
        clipDurationMs <= 6500L -> 12
        else -> 10
      }
      val frameCount = ((clipDurationMs * targetFps) / 1000L).toInt().coerceIn(4, maxFramesCap)
      val stepMs = (clipDurationMs / frameCount).toInt().coerceAtLeast(40)

      val videoW = retriever
        .extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)
        ?.toIntOrNull() ?: 720
      val videoH = retriever
        .extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)
        ?.toIntOrNull() ?: 1280
      val maxDim = max(videoW, videoH).coerceAtLeast(1)
      val decodeScale = min(1f, maxDecodeDim.toFloat() / maxDim.toFloat())
      val scaledW = (videoW * decodeScale).roundToInt().coerceAtLeast(64)
      val scaledH = (videoH * decodeScale).roundToInt().coerceAtLeast(64)

      val frames = ArrayList<Pair<Bitmap, Int>>(frameCount)
      for (i in 0 until frameCount) {
        val tMs = startMs + i.toLong() * stepMs
        val timeUs = tMs * 1000L
        val bmp = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
          retriever.getScaledFrameAtTime(
            timeUs,
            MediaMetadataRetriever.OPTION_CLOSEST,
            scaledW,
            scaledH
          )
        } else {
          retriever.getFrameAtTime(timeUs, MediaMetadataRetriever.OPTION_CLOSEST)
        }
        if (bmp != null) {
          frames.add(bmp to stepMs)
        }
        onRead(i + 1, frameCount)
      }
      return frames
    } finally {
      try {
        retriever.release()
      } catch (_: Exception) {}
    }
  }

  fun decodeOrientedBitmap(context: Context, uri: Uri): Bitmap? {
    val boundsOpts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    context.contentResolver.openInputStream(uri)?.use {
      BitmapFactory.decodeStream(it, null, boundsOpts)
    }
    val rawW = boundsOpts.outWidth
    val rawH = boundsOpts.outHeight
    if (rawW <= 0 || rawH <= 0) return null

    var sampleSize = 1
    while (max(rawW / sampleSize, rawH / sampleSize) > 2048) {
      sampleSize *= 2
    }

    val decodeOpts = BitmapFactory.Options().apply {
      inSampleSize = sampleSize
      inPreferredConfig = Bitmap.Config.ARGB_8888
    }
    val bmp = context.contentResolver.openInputStream(uri)?.use {
      BitmapFactory.decodeStream(it, null, decodeOpts)
    } ?: return null

    val rotation = try {
      context.contentResolver.openInputStream(uri)?.use { stream ->
        val exif = ExifInterface(stream)
        when (
          exif.getAttributeInt(
            ExifInterface.TAG_ORIENTATION,
            ExifInterface.ORIENTATION_NORMAL
          )
        ) {
          ExifInterface.ORIENTATION_ROTATE_90 -> 90f
          ExifInterface.ORIENTATION_ROTATE_180 -> 180f
          ExifInterface.ORIENTATION_ROTATE_270 -> 270f
          else -> 0f
        }
      } ?: 0f
    } catch (_: Exception) {
      0f
    }

    if (rotation == 0f) return bmp
    val matrix = Matrix().apply { postRotate(rotation) }
    val rotated = Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, matrix, true)
    if (rotated !== bmp) bmp.recycle()
    return rotated
  }

  fun generateTrayIconPng(source512: Bitmap, destFile: File) {
    val tray = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(tray)
    canvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    canvas.drawBitmap(
      source512,
      Rect(0, 0, source512.width, source512.height),
      RectF(4f, 4f, 92f, 92f),
      paint
    )
    destFile.outputStream().use { out ->
      tray.compress(Bitmap.CompressFormat.PNG, 90, out)
    }
    tray.recycle()
  }

  fun generateDefaultTrayIconPng(destFile: File, animated: Boolean) {
    val bmp = drawBadgeBitmap(96, if (animated) "GIF" else "WA")
    destFile.outputStream().use { out ->
      bmp.compress(Bitmap.CompressFormat.PNG, 90, out)
    }
    bmp.recycle()
  }

  fun generatePlaceholderWebp(destFile: File, index: Int, animated: Boolean) {
    val bmp1 = drawBadgeBitmap(STICKER_SIZE, "#$index")
    if (!animated) {
      val bytes = compressSingleWebp(bmp1, 75)
      destFile.writeBytes(bytes)
      bmp1.recycle()
    } else {
      val bmp2 = drawBadgeBitmap(STICKER_SIZE, "#$index •")
      val f1 = WebpAnimMuxer.extractFrameSubChunks(compressSingleWebp(bmp1, 70), 400)
      val f2 = WebpAnimMuxer.extractFrameSubChunks(compressSingleWebp(bmp2, 70), 400)
      val muxed = WebpAnimMuxer.muxAnimatedWebp(listOf(f1, f2), STICKER_SIZE, STICKER_SIZE, 0)
      destFile.writeBytes(muxed)
      bmp1.recycle()
      bmp2.recycle()
    }
  }

  private fun drawBadgeBitmap(size: Int, label: String): Bitmap {
    val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bmp)
    canvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)

    val pad = size * 0.16f
    val rect = RectF(pad, pad, size - pad, size - pad)
    val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.argb(235, 18, 28, 36)
      style = Paint.Style.FILL
    }
    val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(37, 211, 102)
      style = Paint.Style.STROKE
      strokeWidth = max(2f, size * 0.03f)
    }
    val r = size * 0.14f
    canvas.drawRoundRect(rect, r, r, bgPaint)
    canvas.drawRoundRect(rect, r, r, strokePaint)

    val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(37, 211, 102)
      textSize = size * 0.2f
      textAlign = Paint.Align.CENTER
      isFakeBoldText = true
    }
    val yPos = size / 2f - (textPaint.descent() + textPaint.ascent()) / 2f
    canvas.drawText(label, size / 2f, yPos, textPaint)
    return bmp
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
