/** Finds the strongest straight image edge using a bounded gradient-weighted Hough transform. */
package com.frieb.wasticker.render

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import com.frieb.wasticker.media.MediaFrames
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.roundToInt
import kotlin.math.sin

internal object StraightenAngle {
  fun detect(context: Context, uri: Uri): Double? {
    val source = MediaFrames.decodeOrientedBitmap(context, uri) ?: return null
    val scale = minOf(1f, 320f / maxOf(source.width, source.height))
    val bitmap = Bitmap.createScaledBitmap(
      source,
      (source.width * scale).roundToInt().coerceAtLeast(1),
      (
        source.height *
          scale
        ).roundToInt().coerceAtLeast(1),
      true
    )
    try {
      val pixels = IntArray(bitmap.width * bitmap.height)
      bitmap.getPixels(pixels, 0, bitmap.width, 0, 0, bitmap.width, bitmap.height)
      return strongest(pixels, bitmap.width, bitmap.height)
    } finally {
      if (bitmap !== source) bitmap.recycle()
      source.recycle()
    }
  }

  fun strongest(pixels: IntArray, w: Int, h: Int): Double? {
    if (w < 8 || h < 8) return null
    val distance = hypot(w.toDouble(), h.toDouble()).roundToInt() + 2
    val bins = Array(180) { DoubleArray(distance * 2 + 1) }
    val counts = Array(180) { IntArray(distance * 2 + 1) }
    val cosines = DoubleArray(180) { cos(Math.toRadians(it.toDouble())) }
    val sines = DoubleArray(180) { sin(Math.toRadians(it.toDouble())) }
    for (y in 1 until h - 1) {
      for (x in 1 until w - 1) {
        val i = y * w + x
        // Colour boundaries can be almost identical in luminance. Use the strongest RGB gradient.
        var gx = 0
        var gy = 0
        var squared = 0
        for (shift in 0..16 step 8) {
          val dx = (pixels[i + 1] shr shift and 255) - (pixels[i - 1] shr shift and 255)
          val dy = (pixels[i + w] shr shift and 255) - (pixels[i - w] shr shift and 255)
          val energy = dx * dx + dy * dy
          if (energy > squared) {
            squared = energy
            gx = dx
            gy = dy
          }
        }
        if (squared < 25 * 25) continue
        val strength = kotlin.math.sqrt(squared.toDouble())
        val theta = Math.toDegrees(atan2(gy.toDouble(), gx.toDouble())).roundToInt()
        for (delta in -22..22) {
          val angle = (theta + delta + 360) % 180
          val radius = (x * cosines[angle] + y * sines[angle]).roundToInt() + distance
          bins[angle][radius] += strength
          counts[angle][radius]++
        }
      }
    }
    var best = 0.0
    var direction = 0
    for (angle in bins.indices) {
      for (r in bins[angle].indices) {
        if (counts[angle][r] < maxOf(8, minOf(w, h) / 6)) continue
        if (bins[angle][r] > best) {
          best = bins[angle][r]
          direction = angle
        }
      }
    }
    if (best == 0.0) return null
    return -((direction + 45) % 90 - 45).toDouble()
  }
}
