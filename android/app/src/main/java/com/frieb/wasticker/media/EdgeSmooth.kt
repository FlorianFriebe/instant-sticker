package com.frieb.wasticker.media

import kotlin.math.max
import kotlin.math.roundToInt

/**
 * "Freistellen → Glätte": smooths the edge of a cut-out so it is never stair-stepped. The alpha
 * is blurred and then pulled back to a short soft ramp, so a straight edge stays where it was,
 * jagged corners round off and the edge is always anti-aliased. Alpha only ever goes down (no
 * pixel without colour shows up). Pure, works on ARGB ints, testable without Android.
 */
object EdgeSmooth {
  /** Blur radius in pixels for [strength] 0..100 on a picture of [width]×[height]; at least 1. */
  fun radiusFor(strength: Int, width: Int, height: Int): Int {
    val s = strength.coerceIn(0, 100) / 100f
    return max(1, (s * max(width, height) / 150f).roundToInt())
  }

  /** Smooths the alpha of [argb] ([width]×[height]) in place with a blur of [radius] px. */
  fun apply(argb: IntArray, width: Int, height: Int, radius: Int) {
    if (radius <= 0 || width <= 0 || height <= 0) return
    val n = width * height
    val a = FloatArray(n) { ((argb[it] ushr 24) and 0xFF) / 255f }
    val tmp = FloatArray(n)
    // Two box blurs in each direction are close to a Gaussian.
    repeat(2) {
      boxH(a, tmp, width, height, radius)
      boxV(tmp, a, width, height, radius)
    }
    for (i in 0 until n) {
      val old = (argb[i] ushr 24) and 0xFF
      if (old == 0) continue
      val v = (smoothstep(a[i]) * 255f).roundToInt().coerceIn(0, 255)
      val next = minOf(old, v)
      argb[i] = (next shl 24) or (argb[i] and 0xFFFFFF)
    }
  }

  /** Short soft ramp around the half-way line of the blurred edge. */
  internal fun smoothstep(v: Float): Float {
    val t = ((v - LOW) / (HIGH - LOW)).coerceIn(0f, 1f)
    return t * t * (3f - 2f * t)
  }

  private const val LOW = 0.3f
  private const val HIGH = 0.7f

  private fun boxH(src: FloatArray, dst: FloatArray, w: Int, h: Int, r: Int) {
    val norm = 1f / (2 * r + 1)
    for (y in 0 until h) {
      val row = y * w
      var sum = 0f
      for (k in -r..r) sum += src[row + k.coerceIn(0, w - 1)]
      for (x in 0 until w) {
        dst[row + x] = sum * norm
        sum += src[row + (x + r + 1).coerceAtMost(w - 1)] - src[row + (x - r).coerceAtLeast(0)]
      }
    }
  }

  private fun boxV(src: FloatArray, dst: FloatArray, w: Int, h: Int, r: Int) {
    val norm = 1f / (2 * r + 1)
    for (x in 0 until w) {
      var sum = 0f
      for (k in -r..r) sum += src[k.coerceIn(0, h - 1) * w + x]
      for (y in 0 until h) {
        dst[y * w + x] = sum * norm
        sum += src[(y + r + 1).coerceAtMost(h - 1) * w + x] - src[(y - r).coerceAtLeast(0) * w + x]
      }
    }
  }
}
