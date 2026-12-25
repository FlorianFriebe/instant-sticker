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
import java.util.concurrent.Callable
import java.util.concurrent.ExecutionException
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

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
    val cutoutFast: Boolean = false,
    val cutoutFullFrame: Boolean = false,
    /** With [cutout]: sticker outline around the subject in the border colour. */
    val subjectOutline: Boolean = false,
    /** With [cutout]: colour (ARGB) filled behind the subject, "Freistellen → Hintergrund → Im Sticker". */
    val cutoutBackground: Int? = null,
    /** With [cutout]: the outline stops at the picture's edge instead of running along it. */
    val cutoutClip: Boolean = false,
    /** "Look": colour steps applied to the image (not to frame, lines or texts). */
    val look: List<LookOp> = emptyList(),
    /** "Malen": lines over the image, under the texts. */
    val strokes: List<PaintStroke> = emptyList(),
    val cornerRadii: List<Float>? = null,
    val cornerFill: CornerFill.Options = CornerFill.Options(),
    val borderKind: String = "smooth",
    val borderGapPx: Float = 0f
  ) {
    /** The crop as x, y, width, height: video frames are cut out only there ([SubjectCutout.cutFrames]). */
    fun cutoutCrop(): FloatArray? =
      if (cutoutFullFrame) null else floatArrayOf(cropX, cropY, cropWidth, cropHeight)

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
    val frameDurationMs: Int,
    val frameDurationsMs: List<Int> = emptyList(),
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
    reverse: Boolean = false,
    edits: FrameEdits = FrameEdits(),
    tempo: List<CurvePoint> = emptyList(),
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
      return PreviewRenderResult(StickerGeometry.playbackFrames(files, playback, reverse), TextAnimation.STILL_FRAME_MS)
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
    val times = TimeMap.of(tempo, safeSpeed.toDouble(), trimStartMs.toDouble(), trimEndMs.toDouble())
    val maxPreviewFrames = 24
    val readFrames: List<Pair<Bitmap, Int>> = if (kind == "gif") {
      val rawBytes = MediaFrames.openInputBytes(context, uri)
      val decoded = withEdits(
        when {
          rawBytes != null && isGifHeader(rawBytes) ->
            MediaFrames.extractGifFrames(rawBytes, trimStartMs, trimEndMs)
          rawBytes != null && WebpAnimMuxer.isAnimatedWebp(rawBytes) ->
            MediaFrames.extractAnimatedWebpFrames(rawBytes, trimStartMs, trimEndMs)
          else -> emptyList()
        },
        edits,
        trimStartMs
      )
      val kept = StickerGeometry.subsampleFrames(decoded, maxPreviewFrames)
      val keptSet = kept.map { it.first }.toSet()
      decoded.forEach { (b, _) -> if (b !in keptSet && !b.isRecycled) b.recycle() }
      withSpeed(kept, times, trimStartMs)
    } else {
      val decoded = withEdits(
        MediaFrames.extractVideoFrames(
          context,
          uri,
          trimStartMs,
          trimEndMs,
          maxFramesCap = maxPreviewFrames,
          maxDecodeDim = 540
        ),
        edits,
        trimStartMs
      )
      if (tempo.isEmpty()) decoded else withSpeed(decoded, times, trimStartMs)
    }

    if (readFrames.isEmpty()) {
      throw IllegalArgumentException("Vorschau konnte nicht geladen werden.")
    }
    // "Freistellen" on a video or GIF: each frame is cut out on its own.
    val frames = if (spec.cutout) {
      SubjectCutout.cutFrames(context, readFrames, spec.cutoutCrop(), spec.cutoutFast) { done, total ->
        onProgress.report(ExportProgress.readFraction(done, total), "cutout", done, total)
      }
    } else {
      readFrames
    }

    val durations = frames.map { it.second }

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

    val playedFiles = StickerGeometry.playbackFrames(outFiles, playback, reverse)
    // GIF frames, and all with a tempo curve, already run at the chosen speed, each for its own time.
    val timed = kind == "gif" || tempo.isNotEmpty()
    val perFrameMs = StickerGeometry.previewFrameDurationMs(durations, if (timed) 1f else safeSpeed)
    val timings = if (timed) {
      StickerGeometry.playbackFrames(durations, playback, reverse)
    } else {
      emptyList()
    }
    return PreviewRenderResult(playedFiles, perFrameMs, timings)
  }

  /** [frames] with the frame edits applied; dropped bitmaps are recycled. */
  private fun withEdits(frames: List<Pair<Bitmap, Int>>, edits: FrameEdits, startMs: Long): List<Pair<Bitmap, Int>> {
    val applied = edits.apply(frames, startMs)
    applied.dropped.forEach { if (!it.isRecycled) it.recycle() }
    return applied.kept
  }

  /** [frames] of the clip from [startMs] on at the tempo of [times]; frames too short to show are recycled. */
  private fun withSpeed(frames: List<Pair<Bitmap, Int>>, times: TimeMap, startMs: Long): List<Pair<Bitmap, Int>> {
    val timed = FrameTiming.atTempo(frames) { times.playedOn(startMs + it) }
    timed.dropped.forEach { if (!it.isRecycled) it.recycle() }
    return timed.kept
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
    reverse: Boolean = false,
    quality: ExportQuality = ExportQuality.BALANCED,
    onProgress: ExportProgress = ExportProgress { _, _, _, _ -> }
  ): EncodedStickerOutput {
    val decoded = MediaFrames.decodeOrientedBitmap(context, uri)
      ?: throw IllegalArgumentException("Bild konnte nicht geladen werden.")
    val count = TextAnimation.STILL_FRAMES
    val frames = ArrayList<Pair<Bitmap, Int>>(count)
    try {
      repeat(count) { i ->
        val frame = StickerFrameRenderer.renderCroppedStickerFrame(decoded, spec, i.toFloat() / count)
        frames.add(frame to TextAnimation.STILL_FRAME_MS)
        onProgress.report(ExportProgress.cropFraction(i + 1, count), "crop", i + 1, count)
      }
    } catch (failure: Throwable) {
      frames.forEach { (frame, _) -> frame.recycle() }
      throw failure
    } finally {
      if (!decoded.isRecycled) decoded.recycle()
    }
    return encodeAnimated(frames, playback, reverse, quality, onProgress)
  }

  fun createStaticSticker(
    context: Context,
    uri: Uri,
    spec: CropStyleSpec,
    quality: ExportQuality = ExportQuality.BALANCED,
  ): EncodedStickerOutput {
    val decoded = MediaFrames.decodeOrientedBitmap(context, uri)
      ?: throw IllegalArgumentException("Bild konnte nicht geladen werden.")

    val rendered = try {
      StickerFrameRenderer.renderCroppedStickerFrame(decoded, spec)
    } finally {
      if (!decoded.isRecycled) decoded.recycle()
    }

    val finalBytes = encodeStatic(rendered, quality)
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
    reverse: Boolean = false,
    edits: FrameEdits = FrameEdits(),
    tempo: List<CurvePoint> = emptyList(),
    quality: ExportQuality = ExportQuality.BALANCED,
    onProgress: ExportProgress = ExportProgress { _, _, _, _ -> }
  ): EncodedStickerOutput {
    val safeSpeed = StickerGeometry.clampSpeed(speedMultiplier)
    val times = TimeMap.of(tempo, safeSpeed.toDouble(), trimStartMs.toDouble(), trimEndMs.toDouble())
    onProgress.report(0f, "read", 0, 0)
    val onRead = { done: Int, total: Int ->
      onProgress.report(ExportProgress.readFraction(done, total), "read", done, total)
    }
    val rawBytes = if (kind == "gif") {
      context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
    } else {
      null
    }

    val read: List<Pair<Bitmap, Int>> = when {
      rawBytes != null && isGifHeader(rawBytes) ->
        MediaFrames.extractGifFrames(rawBytes, trimStartMs, trimEndMs, onRead)
      rawBytes != null && WebpAnimMuxer.isAnimatedWebp(rawBytes) ->
        MediaFrames.extractAnimatedWebpFrames(rawBytes, trimStartMs, trimEndMs)
      else ->
        MediaFrames.extractVideoFrames(context, uri, trimStartMs, trimEndMs, onRead = onRead)
    }
    // "Trimmen → Frames": take frames out or show them longer before anything else is done.
    // The tempo comes with it, so frames too short to show are not cut out or rendered.
    val sourceFrames = withSpeed(withEdits(read, edits, trimStartMs), times, trimStartMs)

    if (sourceFrames.isEmpty()) {
      throw IllegalArgumentException("Keine animierten Frames im gewählten Zeitraum gefunden.")
    }

    // "Freistellen" on a video or GIF: each frame is cut out on its own (part of "read").
    val cutFrames = if (spec.cutout) {
      SubjectCutout.cutFrames(context, sourceFrames, spec.cutoutCrop(), spec.cutoutFast) { done, total ->
        onProgress.report(ExportProgress.readFraction(done, total), "cutout", done, total)
      }
    } else {
      sourceFrames
    }

    // Ensure at least 2 frames so WhatsApp always treats it as animated
    val normalizedSource = if (cutFrames.size == 1) {
      val (only, duration) = cutFrames[0]
      val clone = only.copy(Bitmap.Config.ARGB_8888, false)
      val half = (duration / 2).coerceAtLeast(200)
      listOf(only to half, clone to maxOf(200, duration - half))
    } else {
      cutFrames
    }

    // Render all extracted frames to 512x512 cropped sticker bitmaps
    val stickerFrames = ArrayList<Pair<Bitmap, Int>>(normalizedSource.size)
    try {
      normalizedSource.forEachIndexed { i, (bmp, dur) ->
        val progress = i.toFloat() / normalizedSource.size
        val frame = StickerFrameRenderer.renderCroppedStickerFrame(bmp, spec, progress) to dur
        stickerFrames.add(frame)
        onProgress.report(
          ExportProgress.cropFraction(i + 1, normalizedSource.size),
          "crop",
          i + 1,
          normalizedSource.size
        )
      }
    } catch (failure: Throwable) {
      stickerFrames.forEach { (frame, _) -> frame.recycle() }
      throw failure
    } finally {
      normalizedSource.forEach { (bmp, _) ->
        if (!bmp.isRecycled) bmp.recycle()
      }
    }

    return encodeAnimated(stickerFrames, playback, reverse, quality, onProgress, mirrorTime = kind == "video")
  }

  /**
   * Encodes rendered 512×512 frames as animated WebP under WhatsApp's limit; recycles them.
   * [mirrorTime]: "Hin und her" lasts exactly twice the clip, like the video's sound.
   */
  private fun encodeAnimated(
    stickerFrames: List<Pair<Bitmap, Int>>,
    playback: String?,
    reverse: Boolean,
    quality: ExportQuality,
    onProgress: ExportProgress,
    mirrorTime: Boolean = false
  ): EncodedStickerOutput {
    // Frames that look the same (GIF pauses, a recording repeating GIF frames) become one longer
    // frame: same look, fewer bytes, so more real motion fits under the limit.
    val samples = HashMap<Bitmap, IntArray>()
    val (merged, _) = StickerGeometry.mergeDuplicateFrames(stickerFrames) { a, b ->
      StickerGeometry.samplesNearlyEqual(
        samples.getOrPut(a) { sampleGrid(a) },
        samples.getOrPut(b) { sampleGrid(b) }
      )
    }

    // "Rückwärts" turns the order round, "Hin und her" repeats it backwards; "Einmal" stops after one run.
    val inOrder = StickerGeometry.playbackFrames(merged, playback, reverse)
    val played = if (mirrorTime && StickerGeometry.isBounce(playback)) {
      FrameTiming.stretchTo(inOrder, merged.sumOf { it.second } * 2)
    } else {
      inOrder
    }
    val loopCount = StickerGeometry.loopCountFor(playback)
    val presets = quality.animatedPresets(played.sumOf { it.second })
    val target = quality.animatedTargetBytes
    val pool = Executors.newFixedThreadPool(encodeThreads())
    var attempt = 0
    var chosenBytes: ByteArray? = null
    var chosenCount = played.size

    /** One real encode with [maxFrames] at [quality]; the progress ring moves on per attempt. */
    fun encode(maxFrames: Int, quality: Int, phase: String = if (attempt == 0) "encode" else "shrink"): ByteArray {
      val frames = StickerGeometry.subsampleFrames(played, maxFrames)
      val thisAttempt = attempt++
      val bytes = encodeFrames(frames, quality, loopCount, pool) { done, total ->
        onProgress.report(ExportProgress.encodeFraction(thisAttempt, done, total), phase, done, total)
      }
      chosenCount = frames.size
      return bytes
    }

    try {
      val probe = presets.first()
      val probeBytes = encode(probe.maxFrames, probe.quality)
      val probeCount = chosenCount
      chosenBytes = probeBytes
      if (probeBytes.size <= target) {
        // Room left under the limit goes into a sharper picture (one more encode at most).
        val sharper = EncodeBudget.sharperQuality(probeBytes.size, probe.quality, target)
        if (sharper != null) {
          val sharp = encode(probe.maxFrames, sharper, "encode")
          if (sharp.size <= target) chosenBytes = sharp else chosenCount = probeCount
        }
      } else if (presets.size > 1) {
        // Jump straight to the preset that should fit instead of trying every step on the way.
        val jump = if (quality == ExportQuality.BALANCED || quality == ExportQuality.SMALL) {
          EncodeBudget.firstLikelyFit(presets, probeBytes.size, probeCount, target) {
            StickerGeometry.subsampleFrames(played, it.maxFrames).size
          }
        } else {
          1
        }
        var i = jump
        while (i < presets.size) {
          val bytes = encode(presets[i].maxFrames, presets[i].quality)
          chosenBytes = bytes
          if (bytes.size <= target) {
            // Jumped too far (lots of room left): the step before may fit too and is sharper.
            if (i == jump && i > 1 && bytes.size < target * 0.7) {
              val count = chosenCount
              val back = encode(presets[i - 1].maxFrames, presets[i - 1].quality)
              if (back.size <= target) chosenBytes = back else chosenCount = count
            }
            break
          }
          i++
        }
      }

      val finalBytes = chosenBytes
        ?: throw IllegalStateException("Animierter Sticker konnte nicht kodiert werden.")
      if (finalBytes.size > 500 * 1024) {
        throw StickerTooLargeException(finalBytes.size)
      }

      return EncodedStickerOutput(
        bytes = finalBytes,
        previewBitmap = stickerFrames.first().first.copy(Bitmap.Config.ARGB_8888, false),
        animated = true,
        frameCount = chosenCount
      )
    } finally {
      pool.shutdownNow()
      // Native compression can outlive interruption. Leave live inputs to GC on timeout.
      if (pool.awaitTermination(1, TimeUnit.SECONDS)) {
        stickerFrames.forEach { (bmp, _) -> if (!bmp.isRecycled) bmp.recycle() }
      }
    }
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

  /** Threads for encoding frames side by side; one stays free for the rest of the phone. */
  private fun encodeThreads(): Int =
    (Runtime.getRuntime().availableProcessors() - 1).coerceIn(1, 4)

  /**
   * Encodes [frames] as one animated WebP at [quality]. Each frame stores only the rectangle that
   * changed ("bewegte Stellen", [FrameDelta]); frames are compressed in parallel on [pool].
   * [onFrame] runs on this thread, in order, so it may throw to cancel.
   */
  private fun encodeFrames(
    frames: List<Pair<Bitmap, Int>>,
    quality: Int,
    loopCount: Int,
    pool: ExecutorService,
    onFrame: (done: Int, total: Int) -> Unit
  ): ByteArray {
    val w = STICKER_SIZE
    val h = STICKER_SIZE
    val current = IntArray(w * h)
    var shown: IntArray? = null
    val boxes = frames.map { (bmp, _) ->
      bmp.getPixels(current, 0, w, 0, 0, w, h)
      val box = FrameDelta.changedBox(shown, current, w, h)
      val s = shown
      if (s == null) shown = current.copyOf() else FrameDelta.apply(s, current, w, box)
      box
    }
    val futures = frames.mapIndexed { i, (bmp, durMs) ->
      pool.submit(
        Callable {
          val box = boxes[i]
          val whole = box.width == w && box.height == h
          val region = if (whole) bmp else Bitmap.createBitmap(bmp, box.x, box.y, box.width, box.height)
          try {
            WebpAnimMuxer.extractFrameSubChunks(compressSingleWebp(region, quality), durMs).copy(
              x = box.x,
              y = box.y,
              width = box.width,
              height = box.height,
              keepCanvas = true
            )
          } finally {
            if (region !== bmp) region.recycle()
          }
        }
      )
    }
    val payloads = futures.mapIndexed { i, f ->
      val payload = try {
        f.get()
      } catch (e: ExecutionException) {
        throw e.cause ?: e
      }
      onFrame(i + 1, futures.size)
      payload
    }
    return WebpAnimMuxer.muxAnimatedWebp(payloads, w, h, loopCount)
  }

  /**
   * Static sticker bytes: lossless when that fits WhatsApp's 100 KB (text stays crisp), else the
   * highest lossy quality that fits, else the smallest.
   */
  private fun encodeStatic(rendered: Bitmap, quality: ExportQuality): ByteArray {
    val target = quality.staticTargetBytes
    val lossless = compressLosslessWebp(rendered)
    if (lossless.size <= target) return lossless
    val cache = HashMap<Int, ByteArray>()
    fun at(q: Int) = cache.getOrPut(q) { compressSingleWebp(rendered, q) }
    val low = if (quality == ExportQuality.SMALL) 1 else 20
    val best = EncodeBudget.highestFitting(low, 95) { at(it).size <= target }
    return at(best ?: low)
  }

  /** Lossless WebP of [bitmap] (quality 100 means lossless before Android 11). */
  private fun compressLosslessWebp(bitmap: Bitmap): ByteArray {
    val out = ByteArrayOutputStream(64 * 1024)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      bitmap.compress(Bitmap.CompressFormat.WEBP_LOSSLESS, 75, out)
    } else {
      @Suppress("DEPRECATION")
      bitmap.compress(Bitmap.CompressFormat.WEBP, 100, out)
    }
    return out.toByteArray()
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
