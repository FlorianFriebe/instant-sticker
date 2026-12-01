package com.frieb.wasticker

import android.content.Context
import android.graphics.Bitmap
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

    val source = WebpStickerEngine.decodeOrientedBitmap(context, uri)
      ?: throw CutoutException("CUTOUT_READ", "Bild konnte nicht gelesen werden.")

    val options = SubjectSegmenterOptions.Builder()
      .enableForegroundBitmap()
      .build()
    val segmenter = SubjectSegmentation.getClient(options)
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

  private fun hash(value: String): String =
    MessageDigest.getInstance("SHA-1").digest(value.toByteArray())
      .take(10)
      .joinToString("") { "%02x".format(it) }
}
