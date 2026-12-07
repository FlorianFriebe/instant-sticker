package com.frieb.wasticker.render

import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sqrt

/**
 * Smooth outline around a cut-out subject ("Freistellen → Kontur"), free of Android types.
 *
 * The subject's alpha is softened a little, then an exact Euclidean distance field
 * gives every pixel its distance to the subject. The outline covers all pixels closer
 * than the radius, with a one-pixel soft edge, so it is round and not stair-stepped.
 */
object OutlineField {

  /** Stands for "no subject pixel" in the distance field; finite so the math stays defined. */
  private const val FAR = 1e12

  /** Box-blur radius that smooths the mask for an outline of [radius] px. */
  fun smoothRadius(radius: Float): Int = 1 + (radius / 8f).toInt()

  /**
   * Outline coverage (0..1) per pixel of a [width]×[height] image whose subject is given
   * by the alpha of [argb]. Pixels of the subject itself are 1.
   */
  fun coverage(argb: IntArray, width: Int, height: Int, radius: Float): FloatArray {
    val n = width * height
    val out = FloatArray(n)
    if (radius <= 0f || width <= 0 || height <= 0 || argb.size < n) return out
    val alpha = FloatArray(n) { (argb[it] ushr 24) / 255f }
    val r = smoothRadius(radius)
    boxBlur(alpha, width, height, r)
    boxBlur(alpha, width, height, r)
    val field = DoubleArray(n) { if (alpha[it] >= 0.5f) 0.0 else FAR }
    squaredDistance(field, width, height)
    for (i in 0 until n) {
      out[i] = (radius + 0.5f - sqrt(field[i]).toFloat()).coerceIn(0f, 1f)
    }
    return out
  }

  /** Coverage as 0..255 alpha values. */
  fun alphaBytes(coverage: FloatArray, colorAlpha: Int): IntArray =
    IntArray(coverage.size) { (coverage[it] * colorAlpha).roundToInt().coerceIn(0, 255) }

  /** In-place box blur of [values] (rows, then columns) with [r] pixels on each side. */
  fun boxBlur(values: FloatArray, width: Int, height: Int, r: Int) {
    if (r <= 0) return
    val line = FloatArray(max(width, height))
    for (y in 0 until height) {
      for (x in 0 until width) line[x] = values[y * width + x]
      blurLine(line, width, r) { x, v -> values[y * width + x] = v }
    }
    for (x in 0 until width) {
      for (y in 0 until height) line[y] = values[y * width + x]
      blurLine(line, height, r) { y, v -> values[y * width + x] = v }
    }
  }

  private inline fun blurLine(line: FloatArray, len: Int, r: Int, write: (Int, Float) -> Unit) {
    var sum = 0f
    var count = 0
    for (i in 0 until min(r, len)) {
      sum += line[i]
      count++
    }
    for (i in 0 until len) {
      val add = i + r
      if (add < len) {
        sum += line[add]
        count++
      }
      val drop = i - r - 1
      if (drop >= 0) {
        sum -= line[drop]
        count--
      }
      write(i, sum / count)
    }
  }

  /**
   * Turns [field] (0 on subject pixels, a huge value elsewhere) into the squared Euclidean
   * distance to the nearest subject pixel (Felzenszwalb & Huttenlocher, two 1-D passes).
   */
  fun squaredDistance(field: DoubleArray, width: Int, height: Int) {
    val size = max(width, height)
    val f = DoubleArray(size)
    val d = DoubleArray(size)
    val v = IntArray(size)
    val z = DoubleArray(size + 1)
    for (x in 0 until width) {
      for (y in 0 until height) f[y] = field[y * width + x]
      distance1d(f, height, d, v, z)
      for (y in 0 until height) field[y * width + x] = d[y]
    }
    for (y in 0 until height) {
      for (x in 0 until width) f[x] = field[y * width + x]
      distance1d(f, width, d, v, z)
      for (x in 0 until width) field[y * width + x] = d[x]
    }
  }

  private fun distance1d(f: DoubleArray, n: Int, d: DoubleArray, v: IntArray, z: DoubleArray) {
    var k = 0
    v[0] = 0
    z[0] = -Double.MAX_VALUE
    z[1] = Double.MAX_VALUE
    for (q in 1 until n) {
      var s = intersect(f, q, v[k])
      while (k > 0 && s <= z[k]) {
        k--
        s = intersect(f, q, v[k])
      }
      k++
      v[k] = q
      z[k] = s
      z[k + 1] = Double.MAX_VALUE
    }
    k = 0
    for (q in 0 until n) {
      while (z[k + 1] < q) k++
      val dq = (q - v[k]).toDouble()
      d[q] = dq * dq + f[v[k]]
    }
  }

  private fun intersect(f: DoubleArray, q: Int, p: Int): Double =
    ((f[q] + q.toDouble() * q) - (f[p] + p.toDouble() * p)) / (2.0 * (q - p))
}
