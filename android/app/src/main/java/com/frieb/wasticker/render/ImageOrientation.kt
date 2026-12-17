package com.frieb.wasticker.render

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import android.net.Uri
import com.frieb.wasticker.media.MediaFrames
import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest

/**
 * "Drehen" and "Spiegeln" in the editor: writes a turned, mirrored and/or slightly
 * tilted copy of a photo, which the editor then uses like the original (crop, cut-out and
 * export read the copy). A tilt is zoomed in so no empty corners show.
 * The copy is always made from the original, so turning several times loses no quality.
 */
internal object ImageOrientation {

  /** Quarter turns clockwise, 0..3; any whole number is accepted. */
  fun normalizeTurns(quarterTurns: Int): Int = ((quarterTurns % 4) + 4) % 4

  /** Size after turning: odd quarter turns swap width and height. */
  fun orientedSize(width: Int, height: Int, quarterTurns: Int): Pair<Int, Int> =
    if (normalizeTurns(quarterTurns) % 2 == 1) height to width else width to height

  /** Largest tilt of the "Winkel" ruler, in degrees either way. */
  const val MAX_ANGLE = 45.0

  /**
   * How much a [width]×[height] picture tilted by [angleDeg] must be magnified to fill
   * its own frame again (1 = no tilt). The kept part is the frame divided by this.
   */
  fun fillScale(width: Int, height: Int, angleDeg: Double): Double {
    if (width <= 0 || height <= 0) return 1.0
    val a = Math.toRadians(kotlin.math.abs(angleDeg.coerceIn(-MAX_ANGLE, MAX_ANGLE)))
    val c = kotlin.math.cos(a)
    val s = kotlin.math.sin(a)
    val w = width.toDouble()
    val h = height.toDouble()
    return maxOf((w * c + h * s) / w, (w * s + h * c) / h)
  }

  /**
   * Tilts [source] by [angleDeg] clockwise around its centre and keeps the largest
   * centred part of the same shape that has no empty corners.
   */
  fun tilt(source: Bitmap, angleDeg: Double, corners: String = "zoom"): Bitmap {
    val angle = angleDeg.coerceIn(-MAX_ANGLE, MAX_ANGLE)
    if (kotlin.math.abs(angle) < 0.01) return source
    val k = if (corners == "zoom") fillScale(source.width, source.height, angle) else 1.0
    val outW = maxOf(1, (source.width / k).toInt())
    val outH = maxOf(1, (source.height / k).toInt())
    val out = Bitmap.createBitmap(outW, outH, Bitmap.Config.ARGB_8888)
    val matrix = Matrix().apply {
      postTranslate(-source.width / 2f, -source.height / 2f)
      postRotate(angle.toFloat())
      postTranslate(outW / 2f, outH / 2f)
    }
    val canvas = Canvas(out)
    val paint = Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG)
    if (corners == "fill") {
      fillTiltWedges(canvas, source, matrix)
    }
    canvas.drawBitmap(source, matrix, paint)
    return out
  }

  /** Each triangular opening takes the average of the edge pixels it touches. */
  private fun fillTiltWedges(canvas: Canvas, source: Bitmap, matrix: Matrix) {
    val w = source.width.toFloat()
    val h = source.height.toFloat()
    val reach = w + h
    val paint = Paint()
    fun edge(horizontal: Boolean, far: Boolean): Int = CornerFill.average(
      (0..32).map { i ->
        val x = if (horizontal) {
          (i * (source.width - 1) / 32)
        } else if (far) {
          source.width - 1
        } else {
          0
        }
        val y = if (horizontal) {
          if (far) source.height - 1 else 0
        } else {
          i * (source.height - 1) / 32
        }
        source.getPixel(x, y)
      }
    )
    val saved = canvas.save()
    canvas.concat(matrix)
    paint.color = edge(true, false)
    canvas.drawRect(-reach, -reach, w + reach, 0f, paint)
    paint.color = edge(true, true)
    canvas.drawRect(-reach, h, w + reach, h + reach, paint)
    paint.color = edge(false, false)
    canvas.drawRect(-reach, 0f, 0f, h, paint)
    paint.color = edge(false, true)
    canvas.drawRect(w, 0f, w + reach, h, paint)
    canvas.restoreToCount(saved)
  }

  /** Mirrors left/right first (when [flipH]), then turns clockwise. */
  fun transform(source: Bitmap, quarterTurns: Int, flipH: Boolean): Bitmap {
    val turns = normalizeTurns(quarterTurns)
    if (turns == 0 && !flipH) return source
    val matrix = Matrix().apply {
      if (flipH) postScale(-1f, 1f)
      postRotate(90f * turns)
    }
    return Bitmap.createBitmap(source, 0, 0, source.width, source.height, matrix, true)
  }

  /** Writes the turned/mirrored copy of [uri] to the cache and returns the file. */
  fun writeOriented(
    context: Context,
    uri: Uri,
    quarterTurns: Int,
    flipH: Boolean,
    angleDeg: Double = 0.0,
    corners: String = "zoom"
  ): File {
    val turns = normalizeTurns(quarterTurns)
    val angle = Math.round(angleDeg.coerceIn(-MAX_ANGLE, MAX_ANGLE) * 10) / 10.0
    val dir = File(context.cacheDir, "oriented").apply { mkdirs() }
    val source = MediaFrames.decodeOrientedBitmap(context, uri)
      ?: throw IllegalArgumentException("Bild konnte nicht gelesen werden.")
    val alpha = source.hasAlpha() || corners == "empty"
    val out = File(dir, "oriented_${hash("$uri|$turns|$flipH|$angle|$corners")}.${if (alpha) "png" else "jpg"}")
    if (out.exists()) {
      source.recycle()
      return out
    }
    val turned = transform(source, turns, flipH)
    val result = tilt(turned, angle, corners)
    if (result !== turned && turned !== source) turned.recycle()
    FileOutputStream(out).use {
      if (alpha) {
        result.compress(Bitmap.CompressFormat.PNG, 100, it)
      } else {
        result.compress(Bitmap.CompressFormat.JPEG, 95, it)
      }
    }
    if (result !== source) result.recycle()
    source.recycle()
    return out
  }

  private fun hash(value: String): String =
    MessageDigest.getInstance("SHA-1").digest(value.toByteArray())
      .take(10)
      .joinToString("") { "%02x".format(it) }
}
