package com.frieb.wasticker.media

/**
 * Turns one YUV 4:2:0 video frame (the planes a hardware decoder hands out) into ARGB pixels,
 * optionally keeping only every [step]-th pixel to shrink large frames cheaply.
 * BT.601 limited range, which phone video and screen recordings use. Pure Kotlin, covered by JUnit.
 */
internal object YuvToArgb {

  /** One plane: its bytes, the bytes per row and the bytes from one pixel to the next. */
  class Plane(val bytes: ByteArray, val rowStride: Int, val pixelStride: Int)

  /** Output width for a crop [width] read every [step] pixels. */
  fun outSize(size: Int, step: Int): Int = (size / step.coerceAtLeast(1)).coerceAtLeast(1)

  /**
   * ARGB of the area [left], [top], [width] × [height] of the frame, every [step]-th pixel.
   * The result has [outSize] (width) × [outSize] (height) pixels.
   */
  fun convert(
    y: Plane,
    u: Plane,
    v: Plane,
    left: Int,
    top: Int,
    width: Int,
    height: Int,
    step: Int = 1
  ): IntArray {
    val s = step.coerceAtLeast(1)
    val outW = outSize(width, s)
    val outH = outSize(height, s)
    val out = IntArray(outW * outH)
    val yb = y.bytes
    val ub = u.bytes
    val vb = v.bytes
    for (oy in 0 until outH) {
      val sy = top + oy * s
      val yRow = sy * y.rowStride
      val uvRowU = (sy shr 1) * u.rowStride
      val uvRowV = (sy shr 1) * v.rowStride
      var o = oy * outW
      for (ox in 0 until outW) {
        val sx = left + ox * s
        out[o++] = argb(
          yb.getOrZero(yRow + sx * y.pixelStride),
          ub.getOrZero(uvRowU + (sx shr 1) * u.pixelStride, 128),
          vb.getOrZero(uvRowV + (sx shr 1) * v.pixelStride, 128)
        )
      }
    }
    return out
  }

  /** One pixel from its three samples (0..255 each). */
  fun argb(y: Int, u: Int, v: Int): Int {
    val yy = (y - 16).coerceAtLeast(0) * 1193
    val cu = u - 128
    val cv = v - 128
    val r = clamp((yy + 1634 * cv) shr 10)
    val g = clamp((yy - 833 * cv - 400 * cu) shr 10)
    val b = clamp((yy + 2066 * cu) shr 10)
    return (0xFF shl 24) or (r shl 16) or (g shl 8) or b
  }

  private fun ByteArray.getOrZero(i: Int, fallback: Int = 0): Int =
    if (i in indices) this[i].toInt() and 0xFF else fallback

  private fun clamp(c: Int): Int = if (c < 0) {
    0
  } else if (c > 255) {
    255
  } else {
    c
  }
}
