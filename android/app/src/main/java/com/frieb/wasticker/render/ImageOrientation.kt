package com.frieb.wasticker.render

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Matrix
import android.net.Uri
import com.frieb.wasticker.media.MediaFrames
import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest

/**
 * "Drehen" and "Spiegeln" in the editor: writes a turned and/or mirrored copy of a photo,
 * which the editor then uses like the original (crop, cut-out and export read the copy).
 * The copy is always made from the original, so turning several times loses no quality.
 */
internal object ImageOrientation {

  /** Quarter turns clockwise, 0..3; any whole number is accepted. */
  fun normalizeTurns(quarterTurns: Int): Int = ((quarterTurns % 4) + 4) % 4

  /** Size after turning: odd quarter turns swap width and height. */
  fun orientedSize(width: Int, height: Int, quarterTurns: Int): Pair<Int, Int> =
    if (normalizeTurns(quarterTurns) % 2 == 1) height to width else width to height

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
  fun writeOriented(context: Context, uri: Uri, quarterTurns: Int, flipH: Boolean): File {
    val turns = normalizeTurns(quarterTurns)
    val dir = File(context.cacheDir, "oriented").apply { mkdirs() }
    val source = MediaFrames.decodeOrientedBitmap(context, uri)
      ?: throw IllegalArgumentException("Bild konnte nicht gelesen werden.")
    val alpha = source.hasAlpha()
    val out = File(dir, "oriented_${hash("$uri|$turns|$flipH")}.${if (alpha) "png" else "jpg"}")
    if (out.exists()) {
      source.recycle()
      return out
    }
    val result = transform(source, turns, flipH)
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
