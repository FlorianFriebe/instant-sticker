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
object WebpStickerEngine {

  private const val STICKER_SIZE = 512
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
    val topText: String = "",
    val bottomText: String = "",
    val textSizeScale: Float = 1.0f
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
    val srcW = source.width.coerceAtLeast(1)
    val srcH = source.height.coerceAtLeast(1)

    val cx = spec.cropX.coerceIn(0f, 0.98f)
    val cy = spec.cropY.coerceIn(0f, 0.98f)
    val cw = spec.cropWidth.coerceIn(0.02f, 1f - cx)
    val ch = spec.cropHeight.coerceIn(0.02f, 1f - cy)

    val srcLeft = (cx * srcW).roundToInt().coerceIn(0, srcW - 1)
    val srcTop = (cy * srcH).roundToInt().coerceIn(0, srcH - 1)
    val srcRight = ((cx + cw) * srcW).roundToInt().coerceIn(srcLeft + 1, srcW)
    val srcBottom = ((cy + ch) * srcH).roundToInt().coerceIn(srcTop + 1, srcH)

    val cropW = (srcRight - srcLeft).toFloat()
    val cropH = (srcBottom - srcTop).toFloat()

    val hasBorder = spec.borderStyle != "none" && spec.borderWidthPx > 0
    val strokeW = if (hasBorder) spec.borderWidthPx.toFloat().coerceIn(2f, 28f) else 0f
    // Leave margin for stroke so outer edge never gets clipped at 0 or 512
    val margin = if (hasBorder) (strokeW / 2f + 2f) else 0f
    val maxAvail = STICKER_SIZE - margin * 2f

    val scale = min(maxAvail / cropW, maxAvail / cropH)
    val dstW = (cropW * scale).coerceAtLeast(4f)
    val dstH = (cropH * scale).coerceAtLeast(4f)
    val dstLeft = (STICKER_SIZE - dstW) / 2f
    val dstTop = (STICKER_SIZE - dstH) / 2f
    val dstRect = RectF(dstLeft, dstTop, dstLeft + dstW, dstTop + dstH)

    val minSide = min(dstW, dstH)
    val radius = (minSide * spec.cornerRadiusRatio.coerceIn(0f, 0.5f)).coerceAtLeast(0f)

    val out = Bitmap.createBitmap(STICKER_SIZE, STICKER_SIZE, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(out)
    canvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)

    val imgPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    val srcRect = Rect(srcLeft, srcTop, srcRight, srcBottom)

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
        color = when (spec.borderStyle) {
          "white" -> Color.WHITE
          "black" -> Color.rgb(18, 18, 18)
          else -> Color.WHITE
        }
      }
      if (radius > 0.5f) {
        canvas.drawRoundRect(dstRect, radius, radius, borderPaint)
      } else {
        canvas.drawRect(dstRect, borderPaint)
      }
    }

    // Draw crisp meme text (top / bottom) with classic white fill + black outline
    if (spec.topText.isNotBlank() || spec.bottomText.isNotBlank()) {
      drawMemeText(canvas, dstRect, spec.topText.trim(), isTop = true, scale = spec.textSizeScale)
      drawMemeText(canvas, dstRect, spec.bottomText.trim(), isTop = false, scale = spec.textSizeScale)
    }

    return out
  }

  private fun drawMemeText(
    canvas: Canvas,
    rect: RectF,
    rawText: String,
    isTop: Boolean,
    scale: Float
  ) {
    if (rawText.isBlank()) return
    val text = rawText.uppercase()
    val baseSize = (min(rect.width(), rect.height()) * 0.145f * scale.coerceIn(0.65f, 1.5f))
      .coerceIn(22f, 84f)

    val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.WHITE
      textSize = baseSize
      textAlign = Paint.Align.CENTER
      isFakeBoldText = true
      typeface = android.graphics.Typeface.DEFAULT_BOLD
    }
    val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.BLACK
      style = Paint.Style.STROKE
      strokeWidth = max(4f, baseSize * 0.16f)
      strokeJoin = Paint.Join.ROUND
      textSize = baseSize
      textAlign = Paint.Align.CENTER
      isFakeBoldText = true
      typeface = android.graphics.Typeface.DEFAULT_BOLD
    }

    // Fit text cleanly inside rect width (wrap up to 2 lines if needed)
    val maxTextW = (rect.width() * 0.90f).coerceAtLeast(60f)
    val lines = wrapLines(text, fillPaint, maxTextW)
    val lineHeight = baseSize * 1.12f
    val cx = rect.centerX()

    if (isTop) {
      var y = rect.top + baseSize + rect.height() * 0.04f
      for (line in lines) {
        canvas.drawText(line, cx, y, strokePaint)
        canvas.drawText(line, cx, y, fillPaint)
        y += lineHeight
      }
    } else {
      val totalH = lineHeight * (lines.size - 1)
      var y = rect.bottom - rect.height() * 0.055f - totalH
      for (line in lines) {
        canvas.drawText(line, cx, y, strokePaint)
        canvas.drawText(line, cx, y, fillPaint)
        y += lineHeight
      }
    }
  }

  private fun wrapLines(text: String, paint: Paint, maxW: Float): List<String> {
    if (paint.measureText(text) <= maxW) return listOf(text)
    val words = text.split(Regex("\\s+"))
    if (words.size <= 1) return listOf(text)
    val lines = mutableListOf<String>()
    var current = words[0]
    for (i in 1 until words.size) {
      val candidate = "$current ${words[i]}"
      if (paint.measureText(candidate) <= maxW) {
        current = candidate
      } else {
        lines.add(current)
        current = words[i]
        if (lines.size == 1 && i < words.size - 1) {
          // Put remainder on 2nd line
          val rest = words.subList(i, words.size).joinToString(" ")
          lines.add(rest)
          return lines
        }
      }
    }
    lines.add(current)
    return lines.take(2)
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
    speedMultiplier: Float = 1.0f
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

    val safeSpeed = speedMultiplier.coerceIn(0.4f, 2.5f)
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
      val kept = subsampleFrames(decoded, maxPreviewFrames)
      val keptSet = kept.map { it.first }.toSet()
      decoded.forEach { (b, _) -> if (b !in keptSet && !b.isRecycled) b.recycle() }
      kept
    } else {
      extractVideoFrames(context, uri, trimStartMs, trimEndMs, maxFramesCap = maxPreviewFrames, maxDecodeDim = 540)
    }

    if (sourceFrames.isEmpty()) {
      throw IllegalArgumentException("Vorschau konnte nicht geladen werden.")
    }

    val totalRawMs = sourceFrames.sumOf { it.second }.coerceAtLeast(300)
    val perFrameMs = ((totalRawMs.toFloat() / sourceFrames.size.toFloat()) / safeSpeed)
      .roundToInt()
      .coerceIn(33, 500)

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

    return PreviewRenderResult(outFiles, perFrameMs)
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
          val idx = ((i.toFloat() / max(1, safeCount - 1)) * (allFrames.size - 1))
            .roundToInt()
            .coerceIn(0, allFrames.size - 1)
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
    speedMultiplier: Float = 1.0f
  ): EncodedStickerOutput {
    val safeSpeed = speedMultiplier.coerceIn(0.4f, 2.5f)
    val rawBytes = if (kind == "gif") {
      context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
    } else null

    val sourceFrames: List<Pair<Bitmap, Int>> = when {
      rawBytes != null && isGifHeader(rawBytes) ->
        extractGifFrames(rawBytes, trimStartMs, trimEndMs)
      rawBytes != null && WebpAnimMuxer.isAnimatedWebp(rawBytes) ->
        extractAnimatedWebpFrames(rawBytes, trimStartMs, trimEndMs)
      else ->
        extractVideoFrames(context, uri, trimStartMs, trimEndMs)
    }

    if (sourceFrames.isEmpty()) {
      throw IllegalArgumentException("Keine animierten Frames im gewählten Zeitraum gefunden.")
    }

    // Apply playback speed multiplier cleanly to frame durations
    val speedAdjusted = sourceFrames.map { (bmp, dur) ->
      bmp to (dur / safeSpeed).roundToInt().coerceIn(20, 10_000)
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
      normalizedSource.map { (bmp, dur) ->
        renderCroppedStickerFrame(bmp, spec) to dur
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

    var chosenBytes: ByteArray? = null
    var chosenCount = stickerFrames.size

    try {
      for (preset in presets) {
        val subsampled = subsampleFrames(stickerFrames, preset.maxFrames)
        val payloads = subsampled.map { (bmp, durMs) ->
          val single = compressSingleWebp(bmp, preset.quality)
          WebpAnimMuxer.extractFrameSubChunks(single, durMs)
        }
        val muxed = WebpAnimMuxer.muxAnimatedWebp(payloads, STICKER_SIZE, STICKER_SIZE, 0)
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
      throw IllegalStateException(
        "Das GIF ist selbst bei maximaler Kompression über 500 KB (${finalBytes.size / 1024} KB). Bitte kürze den Zeitraum etwas."
      )
    }

    return EncodedStickerOutput(
      bytes = finalBytes,
      previewBitmap = previewCopy,
      animated = true,
      frameCount = chosenCount
    )
  }

  private fun subsampleFrames(
    frames: List<Pair<Bitmap, Int>>,
    maxFrames: Int
  ): List<Pair<Bitmap, Int>> {
    if (frames.size <= maxFrames || maxFrames < 2) return frames
    val totalDuration = frames.sumOf { it.second }.coerceAtLeast(100)
    val out = ArrayList<Pair<Bitmap, Int>>(maxFrames)
    val step = frames.size.toDouble() / maxFrames.toDouble()
    val perFrameDuration = (totalDuration / maxFrames).coerceIn(24, 10_000)
    for (i in 0 until maxFrames) {
      val idx = (i * step).toInt().coerceIn(0, frames.size - 1)
      out.add(frames[idx].first to perFrameDuration)
    }
    return out
  }

  private fun extractGifFrames(
    gifBytes: ByteArray,
    trimStartMs: Long,
    trimEndMs: Long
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
      val kept = subsampleFrames(collected, 65)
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
    maxDecodeDim: Int = 960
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

  fun isGifHeader(bytes: ByteArray): Boolean {
    if (bytes.size < 6) return false
    val hdr = String(bytes, 0, 6, Charsets.US_ASCII)
    return hdr == "GIF87a" || hdr == "GIF89a"
  }
}
