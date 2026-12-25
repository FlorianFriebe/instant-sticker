/** Reads the photo behind a cut-out and holds the small file helpers all cut-out steps share. */
package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest
import kotlin.math.max
import kotlin.math.roundToInt

object CutoutSource {
  /** Longer side of the finished cut-out. */
  const val FULL_SIDE = 2048

  /** ML Kit wants at least this many pixels; smaller pictures are enlarged first. */
  private const val MIN_SIDE = 512

  /** The upright photo with a longer side of at most [maxSide] and at least [MIN_SIDE]. */
  fun read(context: Context, uri: Uri, maxSide: Int = FULL_SIDE): Bitmap {
    val bmp = MediaFrames.decodeOrientedBitmap(context, uri, maxSide)
      ?: throw SubjectCutout.CutoutException("CUTOUT_READ", "Bild konnte nicht gelesen werden.")
    val long = max(bmp.width, bmp.height)
    if (long >= MIN_SIDE) return bmp
    val k = MIN_SIDE.toFloat() / long
    val big = Bitmap.createScaledBitmap(
      bmp,
      (bmp.width * k).roundToInt().coerceAtLeast(1),
      (bmp.height * k).roundToInt().coerceAtLeast(1),
      true
    )
    if (big !== bmp) bmp.recycle()
    return big
  }

  private var last: Pair<String, Bitmap>? = null

  /** Like [read], but the last picture stays in memory: every brush stroke needs it again. Do not recycle it. */
  @Synchronized
  fun readKept(context: Context, uri: Uri, maxSide: Int): Bitmap {
    val key = "$uri|$maxSide"
    last?.let { (k, bmp) -> if (k == key) return bmp }
    // The old one is left to the garbage collector: a running step may still draw from it.
    last = null
    return read(context, uri, maxSide).also { last = key to it }
  }
}

internal fun cutoutDir(context: Context): File = File(context.cacheDir, "cutouts").apply { mkdirs() }

internal fun hash(value: String): String =
  MessageDigest.getInstance("SHA-1").digest(value.toByteArray())
    .take(10)
    .joinToString("") { "%02x".format(it) }

internal fun Bitmap.pixels(left: Int, top: Int, w: Int, h: Int): IntArray =
  IntArray(w * h).also { getPixels(it, 0, w, left, top, w, h) }

/** Gives [argb] (pixels of a picture as big as [mask]) the alpha of [mask]; the colours stay. */
internal fun withAlphaOf(argb: IntArray, mask: Bitmap) {
  val row = IntArray(mask.width)
  for (y in 0 until mask.height) {
    mask.getPixels(row, 0, mask.width, 0, y, mask.width, 1)
    val at = y * mask.width
    for (x in row.indices) argb[at + x] = (row[x] and ALPHA_BITS) or (argb[at + x] and 0xFFFFFF)
  }
}

internal const val ALPHA_BITS = 0xFF shl 24

internal fun writePng(argb: IntArray, w: Int, h: Int, out: File) {
  val bmp = Bitmap.createBitmap(argb, w, h, Bitmap.Config.ARGB_8888)
  FileOutputStream(out).use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
  bmp.recycle()
}
