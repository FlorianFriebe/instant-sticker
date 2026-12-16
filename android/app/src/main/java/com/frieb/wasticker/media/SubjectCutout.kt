package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.Rect
import android.graphics.Shader
import android.net.Uri
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.segmentation.subject.SubjectSegmentation
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenter
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenterOptions
import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest
import java.util.concurrent.TimeUnit

/**
 * "Freistellen": removes the background of a still image with ML Kit Subject Segmentation.
 * Runs fully on the device through Google Play services; no account or payment needed.
 */
object SubjectCutout {

  class Result(
    val file: File,
    val width: Int,
    val height: Int,
    /** Subject box with a small margin, as a crop suggestion. */
    val bounds: CutoutGeometry.SubjectBounds?
  )

  class CutoutException(val code: String, message: String) : Exception(message)

  /** Blocking; call from a worker thread. Results are cached per source URI. */
  fun create(context: Context, uri: Uri, crop: FloatArray? = null, fast: Boolean = false): Result {
    val dir = File(context.cacheDir, "cutouts").apply { mkdirs() }
    val key = if (crop == null && !fast) uri.toString() else "$uri|$fast|${crop?.joinToString()}"
    val out = File(dir, "cutout_${hash(key)}.png")

    val source = MediaFrames.decodeOrientedBitmap(context, uri)
      ?: throw CutoutException("CUTOUT_READ", "Bild konnte nicht gelesen werden.")

    val options = SubjectSegmenterOptions.Builder()
      .enableForegroundBitmap()
      .build()
    val segmenter = try {
      SubjectSegmentation.getClient(options)
    } catch (e: Exception) {
      source.recycle()
      throw CutoutException(
        "CUTOUT_UNAVAILABLE",
        "Freistellen ist auf diesem Gerät gerade nicht verfügbar (${e.javaClass.simpleName})."
      )
    }
    val foreground: Bitmap = try {
      segmentPart(segmenter, source, segmentBox(source, crop), fast, timeout = 60)
        ?: throw CutoutException("CUTOUT_EMPTY", "Kein Motiv erkannt.")
    } catch (e: CutoutException) {
      throw e
    } catch (e: Exception) {
      throw CutoutException(
        "CUTOUT_UNAVAILABLE",
        "Freistellen ist gerade nicht verfügbar. Es braucht Google Play-Dienste und lädt beim " +
          "ersten Mal kurz nach. Bitte gleich nochmal versuchen."
      )
    } finally {
      segmenter.close()
      source.recycle()
    }

    val w = foreground.width
    val h = foreground.height
    val pixels = IntArray(w * h)
    foreground.getPixels(pixels, 0, w, 0, 0, w, h)
    val bounds = CutoutGeometry.alphaBounds(pixels, w, h)?.let { CutoutGeometry.padded(it) }
      ?: run {
        foreground.recycle()
        throw CutoutException("CUTOUT_EMPTY", "Kein Motiv erkannt.")
      }

    FileOutputStream(out).use { foreground.compress(Bitmap.CompressFormat.PNG, 100, it) }
    foreground.recycle()
    return Result(out, w, h, bounds)
  }

  private const val FRAME_TIMEOUT_S = 15L
  private const val FAIL_FAST_FRAMES = 3

  private fun unavailableMessage(e: Exception?): String =
    if (e is CutoutException && e.code == "CUTOUT_EMPTY") {
      "In der Animation wurde kein Motiv erkannt."
    } else {
      "Freistellen ist gerade nicht verfügbar. Beim ersten Mal laden die Google Play-Dienste das Modell. " +
        "Bitte in ein paar Minuten erneut versuchen."
    }

  /**
   * "Freistellen" for videos and GIFs: every frame cut out on its own with one segmenter.
   * With a [crop] (x, y, width, height normalized) only that part plus a small margin goes to
   * ML Kit ([CutoutGeometry.segmentBox]), so a screen recording's app around the GIF does not
   * pull the segmenter off the subject; the result sits at the same place in a full-size frame.
   * A frame that fails reuses the previous result instead of flashing empty.
   * The input bitmaps are recycled. Blocking; [onFrame] gets (done, total).
   */
  fun cutFrames(
    frames: List<Pair<Bitmap, Int>>,
    crop: FloatArray? = null,
    fast: Boolean = false,
    onFrame: (Int, Int) -> Unit = { _, _ -> }
  ): List<Pair<Bitmap, Int>> {
    val segmenter = try {
      SubjectSegmentation.getClient(SubjectSegmenterOptions.Builder().enableForegroundBitmap().build())
    } catch (e: Exception) {
      frames.forEach { (bmp, _) -> if (!bmp.isRecycled) bmp.recycle() }
      throw CutoutException("CUTOUT_UNAVAILABLE", "Freistellen ist auf diesem Gerät gerade nicht verfügbar.")
    }
    val out = ArrayList<Pair<Bitmap, Int>>(frames.size)
    var failedInARow = 0
    var firstError: Exception? = null
    try {
      frames.forEachIndexed { i, (bmp, dur) ->
        val fg = try {
          val result = segmentPart(segmenter, bmp, segmentBox(bmp, crop), fast)
            ?: throw CutoutException("CUTOUT_EMPTY", "Kein Motiv erkannt.")
          failedInARow = 0
          result
        } catch (e: Exception) {
          if (firstError == null) firstError = e
          failedInARow++
          null
        }
        // The first frames all fail: ML Kit is missing or still loading. Stop instead of
        // making a fully transparent sticker after a long wait.
        if (failedInARow >= FAIL_FAST_FRAMES && failedInARow == i + 1) {
          throw CutoutException("CUTOUT_UNAVAILABLE", unavailableMessage(firstError))
        }
        val previous = out.lastOrNull()?.first
        val frame = fg
          ?: previous?.takeIf { it.width == bmp.width && it.height == bmp.height }?.copy(Bitmap.Config.ARGB_8888, false)
          ?: Bitmap.createBitmap(bmp.width, bmp.height, Bitmap.Config.ARGB_8888)
        if (frame !== bmp && !bmp.isRecycled) bmp.recycle()
        out.add(frame to dur)
        onFrame(i + 1, frames.size)
      }
      if (out.isNotEmpty() && failedInARow == out.size) {
        throw CutoutException("CUTOUT_UNAVAILABLE", unavailableMessage(firstError))
      }
      return out
    } catch (e: Exception) {
      out.forEach { (b, _) -> if (!b.isRecycled) b.recycle() }
      frames.forEach { (b, _) -> if (!b.isRecycled) b.recycle() }
      throw e
    } finally {
      segmenter.close()
    }
  }

  private fun segmentBox(bmp: Bitmap, crop: FloatArray?): CutoutGeometry.PixelBox? =
    crop?.let { CutoutGeometry.segmentBox(bmp.width, bmp.height, it[0], it[1], it[2], it[3]) }

  /** Cuts out [bmp], or only its [box] (placed back at its spot in a full-size frame). */
  private fun segmentPart(
    segmenter: SubjectSegmenter,
    bmp: Bitmap,
    box: CutoutGeometry.PixelBox?,
    fast: Boolean,
    timeout: Long = FRAME_TIMEOUT_S
  ): Bitmap? {
    val part = if (box != null) Bitmap.createBitmap(bmp, box.left, box.top, box.width, box.height) else bmp
    val (width, height) = CutoutGeometry.segmentInputSize(part.width, part.height, fast)
    val input = if (width == part.width && height == part.height) {
      part
    } else {
      Bitmap.createScaledBitmap(part, width, height, true)
    }
    try {
      val cut = Tasks.await(segmenter.process(InputImage.fromBitmap(input, 0)), timeout, TimeUnit.SECONDS)
        .foregroundBitmap ?: return null
      val dest = box ?: if (input === part) return cut else CutoutGeometry.PixelBox(0, 0, bmp.width, bmp.height)
      return placeInFrame(cut, dest, bmp.width, bmp.height)
    } finally {
      if (input !== part && !input.isRecycled) input.recycle()
      if (part !== bmp && !part.isRecycled) part.recycle()
    }
  }

  /** [cut] (the cut-out of [box]) drawn at its place in a transparent [w]×[h] frame; recycles [cut]. */
  private fun placeInFrame(cut: Bitmap, box: CutoutGeometry.PixelBox, w: Int, h: Int): Bitmap {
    val full = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val dst = Rect(box.left, box.top, box.left + box.width, box.top + box.height)
    Canvas(full).drawBitmap(cut, null, dst, Paint(Paint.FILTER_BITMAP_FLAG))
    cut.recycle()
    return full
  }

  /**
   * Fully transparent cut-out of the image's size, for "Selbst": the user paints the subject
   * in with the brush ("Behalten"). Cached per source URI. Blocking.
   */
  fun blank(context: Context, uri: Uri): Result {
    val dir = File(context.cacheDir, "cutouts").apply { mkdirs() }
    val out = File(dir, "blank_${hash(uri.toString())}.png")
    val source = MediaFrames.decodeOrientedBitmap(context, uri)
      ?: throw CutoutException("CUTOUT_READ", "Bild konnte nicht gelesen werden.")
    val w = source.width
    val h = source.height
    source.recycle()
    if (!out.exists()) {
      val empty = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
      FileOutputStream(out).use { empty.compress(Bitmap.CompressFormat.PNG, 100, it) }
      empty.recycle()
    }
    return Result(out, w, h, null)
  }

  /**
   * Applies brush corrections to the ML cut-out [baseFile]: "Entfernen" clears pixels,
   * "Behalten" paints the original image back. Strokes are always replayed on the
   * untouched base, so undo is just a shorter list. Then the edge is smoothed
   * ("Glätte" [smooth] 0..100, never stair-stepped, [EdgeSmooth]). Blocking.
   */
  fun refine(
    context: Context,
    sourceUri: Uri,
    baseFile: File,
    strokes: List<CutoutGeometry.BrushStroke>,
    smooth: Int = 0
  ): File {
    val base = BitmapFactory.decodeFile(baseFile.absolutePath)
      ?: throw CutoutException("CUTOUT_READ", "Freistellung nicht gefunden. Bitte neu starten.")
    val result = base.copy(Bitmap.Config.ARGB_8888, true)
    base.recycle()
    val w = result.width
    val h = result.height

    val needsOriginal = strokes.any { !it.erase || it.mode != CutoutGeometry.MODE_LINE }
    val original: Bitmap? = if (needsOriginal) {
      val decoded = MediaFrames.decodeOrientedBitmap(context, sourceUri)
        ?: throw CutoutException("CUTOUT_READ", "Bild konnte nicht gelesen werden.")
      if (decoded.width == w && decoded.height == h) {
        decoded
      } else {
        Bitmap.createScaledBitmap(decoded, w, h, true).also { if (it !== decoded) decoded.recycle() }
      }
    } else {
      null
    }

    val canvas = Canvas(result)
    val erasePaint = strokePaint().apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.CLEAR) }
    val keepPaint = strokePaint().apply {
      original?.let { shader = BitmapShader(it, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP) }
      xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC)
    }
    for (stroke in strokes) {
      val px = CutoutGeometry.strokePixels(stroke.points, w, h)
      if (px.size < 2) continue
      if (stroke.mode != CutoutGeometry.MODE_LINE) {
        applyRing(context, canvas, original, px, stroke, baseFile, w, h)
        continue
      }
      val path = Path().apply {
        moveTo(px[0], px[1])
        // A single tap still leaves a round dot.
        if (px.size == 2) lineTo(px[0] + 0.1f, px[1])
        var i = 2
        while (i + 1 < px.size) {
          lineTo(px[i], px[i + 1])
          i += 2
        }
      }
      val paint = if (stroke.erase) erasePaint else keepPaint
      paint.strokeWidth = CutoutGeometry.strokeWidthPx(stroke.radius, w, h)
      canvas.drawPath(path, paint)
    }
    original?.recycle()

    val argb = IntArray(w * h)
    result.getPixels(argb, 0, w, 0, 0, w, h)
    EdgeSmooth.apply(argb, w, h, EdgeSmooth.radiusFor(smooth, w, h))
    result.setPixels(argb, 0, w, 0, 0, w, h)

    val prefix = baseFile.nameWithoutExtension + "_r"
    baseFile.parentFile?.listFiles()?.forEach { if (it.name.startsWith(prefix)) it.delete() }
    val out = File(baseFile.parentFile, "$prefix${System.currentTimeMillis()}.png")
    FileOutputStream(out).use { result.compress(Bitmap.CompressFormat.PNG, 100, it) }
    result.recycle()
    return out
  }

  /**
   * "Kreis": fills the ring with the original picture ("area"), or only the subject the
   * segmenter finds inside the ring ("subject"; falls back to the area when it finds none).
   * The segmenter result is cached per ring, because every refine replays all strokes.
   */
  private fun applyRing(
    context: Context,
    canvas: Canvas,
    original: Bitmap?,
    px: FloatArray,
    stroke: CutoutGeometry.BrushStroke,
    baseFile: File,
    w: Int,
    h: Int
  ) {
    val src = original ?: return
    val box = CutoutGeometry.ringBox(px, w, h) ?: return
    val bw = box[2] - box[0]
    val bh = box[3] - box[1]
    val ring = Path().apply {
      moveTo(px[0] - box[0], px[1] - box[1])
      var i = 2
      while (i + 1 < px.size) {
        lineTo(px[i] - box[0], px[i + 1] - box[1])
        i += 2
      }
      close()
    }
    val mask = Bitmap.createBitmap(bw, bh, Bitmap.Config.ARGB_8888)
    val mc = Canvas(mask)
    mc.drawPath(ring, Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL })
    if (stroke.mode == CutoutGeometry.MODE_SUBJECT) {
      val key = baseFile.name + ":" + stroke.points.joinToString(",")
      val subject = ringSubject(context, src, box, hash(key))
      if (subject != null) {
        mc.drawBitmap(subject, 0f, 0f, Paint().apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_IN) })
        subject.recycle()
      }
    }
    // Mask now holds the alpha to replace; give it the original's colours there.
    mc.drawBitmap(
      src,
      Rect(box[0], box[1], box[2], box[3]),
      Rect(0, 0, bw, bh),
      Paint().apply {
        xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC_IN)
      }
    )
    val x = box[0].toFloat()
    val y = box[1].toFloat()
    if (stroke.erase) {
      canvas.drawBitmap(mask, x, y, Paint().apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_OUT) })
    } else {
      canvas.drawBitmap(mask, x, y, Paint().apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_OUT) })
      canvas.drawBitmap(mask, x, y, Paint())
    }
    mask.recycle()
  }

  /** Subject inside [box] of [src] (alpha = subject), cached as a PNG; null when none is found. */
  private fun ringSubject(context: Context, src: Bitmap, box: IntArray, key: String): Bitmap? {
    val dir = File(context.cacheDir, "cutouts").apply { mkdirs() }
    val file = File(dir, "ring_$key.png")
    if (file.exists()) BitmapFactory.decodeFile(file.absolutePath)?.let { return it }
    val part = Bitmap.createBitmap(src, box[0], box[1], box[2] - box[0], box[3] - box[1])
    val segmenter = try {
      SubjectSegmentation.getClient(SubjectSegmenterOptions.Builder().enableForegroundBitmap().build())
    } catch (e: Exception) {
      part.recycle()
      return null
    }
    return try {
      val fg = Tasks.await(segmenter.process(InputImage.fromBitmap(part, 0)), RING_TIMEOUT_S, TimeUnit.SECONDS)
        .foregroundBitmap ?: return null
      FileOutputStream(file).use { fg.compress(Bitmap.CompressFormat.PNG, 100, it) }
      fg
    } catch (e: Exception) {
      null
    } finally {
      segmenter.close()
      part.recycle()
    }
  }

  private const val RING_TIMEOUT_S = 30L

  private fun strokePaint() = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    strokeCap = Paint.Cap.ROUND
    strokeJoin = Paint.Join.ROUND
  }

  private fun hash(value: String): String =
    MessageDigest.getInstance("SHA-1").digest(value.toByteArray())
      .take(10)
      .joinToString("") { "%02x".format(it) }
}
