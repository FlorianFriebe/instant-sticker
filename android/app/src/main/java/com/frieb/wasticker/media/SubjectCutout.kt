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
import android.graphics.Shader
import android.net.Uri
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.segmentation.subject.SubjectSegmentation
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
  fun create(context: Context, uri: Uri): Result {
    val dir = File(context.cacheDir, "cutouts").apply { mkdirs() }
    val out = File(dir, "cutout_${hash(uri.toString())}.png")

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
      val result = Tasks.await(
        segmenter.process(InputImage.fromBitmap(source, 0)),
        60,
        TimeUnit.SECONDS
      )
      result.foregroundBitmap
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
    "Freistellen klappt gerade nicht (" + (e?.message?.take(80) ?: "kein Motiv erkannt") +
      "). Beim ersten Mal lädt Android das Modell über die Google-Play-Dienste, " +
      "das kann ein paar Minuten dauern."

  /**
   * "Freistellen" for videos and GIFs: every frame cut out on its own with one segmenter.
   * The input bitmaps are recycled; a frame without a subject becomes fully transparent.
   * Blocking; [onFrame] gets (done, total).
   */
  fun cutFrames(frames: List<Pair<Bitmap, Int>>, onFrame: (Int, Int) -> Unit = { _, _ -> }): List<Pair<Bitmap, Int>> {
    val segmenter = try {
      SubjectSegmentation.getClient(SubjectSegmenterOptions.Builder().enableForegroundBitmap().build())
    } catch (e: Exception) {
      throw CutoutException("CUTOUT_UNAVAILABLE", "Freistellen ist auf diesem Gerät gerade nicht verfügbar.")
    }
    val out = ArrayList<Pair<Bitmap, Int>>(frames.size)
    var failedInARow = 0
    var firstError: Exception? = null
    try {
      frames.forEachIndexed { i, (bmp, dur) ->
        val fg = try {
          Tasks.await(segmenter.process(InputImage.fromBitmap(bmp, 0)), FRAME_TIMEOUT_S, TimeUnit.SECONDS)
            .foregroundBitmap
            .also { failedInARow = 0 }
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
        val frame = fg ?: Bitmap.createBitmap(bmp.width, bmp.height, Bitmap.Config.ARGB_8888)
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
   * untouched base, so undo is just a shorter list. Blocking.
   */
  fun refine(
    context: Context,
    sourceUri: Uri,
    baseFile: File,
    strokes: List<CutoutGeometry.BrushStroke>
  ): File {
    val base = BitmapFactory.decodeFile(baseFile.absolutePath)
      ?: throw CutoutException("CUTOUT_READ", "Freistellung nicht gefunden. Bitte neu starten.")
    val result = base.copy(Bitmap.Config.ARGB_8888, true)
    base.recycle()
    val w = result.width
    val h = result.height

    val needsOriginal = strokes.any { !it.erase }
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

    val prefix = baseFile.nameWithoutExtension + "_r"
    baseFile.parentFile?.listFiles()?.forEach { if (it.name.startsWith(prefix)) it.delete() }
    val out = File(baseFile.parentFile, "$prefix${System.currentTimeMillis()}.png")
    FileOutputStream(out).use { result.compress(Bitmap.CompressFormat.PNG, 100, it) }
    result.recycle()
    return out
  }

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
