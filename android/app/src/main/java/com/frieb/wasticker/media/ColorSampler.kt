package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri

/**
 * Editor pipette: the colour of a photo at a point, averaged over a few pixels so a
 * single noisy pixel does not decide. The last decoded picture is kept, so dragging
 * the pipette over the same photo stays fast.
 */
internal object ColorSampler {

  private var cachedUri: String? = null
  private var cached: Bitmap? = null

  /** Colour at [nx], [ny] (0..1 of the picture) of [uri] as "#RRGGBB". */
  @Synchronized
  fun sample(context: Context, uri: Uri, nx: Double, ny: Double): String {
    val key = uri.toString()
    val bitmap = cached?.takeIf { cachedUri == key && !it.isRecycled }
      ?: (
        MediaFrames.decodeOrientedBitmap(context, uri)
          ?: throw IllegalArgumentException("Bild konnte nicht gelesen werden.")
        ).also {
        cached?.recycle()
        cached = it
        cachedUri = key
      }
    return averageHex(bitmap, nx, ny, SAMPLE_RADIUS)
  }

  /** Pixels on each side of the point that count towards the average. */
  const val SAMPLE_RADIUS = 1

  /**
   * Average colour of the square of `2 * radius + 1` pixels around [nx], [ny]
   * (kept inside the picture). Transparent pixels count by their opacity.
   */
  fun averageHex(bitmap: Bitmap, nx: Double, ny: Double, radius: Int): String {
    val cx = (nx.coerceIn(0.0, 1.0) * (bitmap.width - 1)).toInt()
    val cy = (ny.coerceIn(0.0, 1.0) * (bitmap.height - 1)).toInt()
    var r = 0.0
    var g = 0.0
    var b = 0.0
    var weight = 0.0
    for (y in (cy - radius)..(cy + radius)) {
      for (x in (cx - radius)..(cx + radius)) {
        if (x !in 0 until bitmap.width || y !in 0 until bitmap.height) continue
        val p = bitmap.getPixel(x, y)
        val a = Color.alpha(p) / 255.0
        r += Color.red(p) * a
        g += Color.green(p) * a
        b += Color.blue(p) * a
        weight += a
      }
    }
    if (weight <= 0.0) return "#FFFFFF"
    return "#%02X%02X%02X".format((r / weight).toInt(), (g / weight).toInt(), (b / weight).toInt())
  }
}
