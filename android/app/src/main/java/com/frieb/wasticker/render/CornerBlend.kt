/** Fills a gap mask with Verlauf, Weiterziehen or one colour and blends it softly into the picture (#316). */
package com.frieb.wasticker.render

import com.frieb.wasticker.render.CornerGaps.alpha
import com.frieb.wasticker.render.CornerGaps.argb
import com.frieb.wasticker.render.CornerGaps.blue
import com.frieb.wasticker.render.CornerGaps.green
import com.frieb.wasticker.render.CornerGaps.red
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt

/** Pure pixel logic on ARGB IntArrays, testable in plain JUnit. */
internal object CornerBlend {
  /** Base blur radius for Verlauf on the 512-px sticker before softness and depth scaling. */
  const val BLUR_PX = 20f

  /** Pixels this close to the gap do not feed the fill (sticker pixels). */
  private const val SEED_PX = 6f

  /** Harmonic relaxation passes inside the gap for seam-free Weiterziehen. */
  private const val RELAX_PASSES = 10

  /**
   * Returns `pixels` with the gap filled. `softPx` (0..100) controls blur softness and curve
   * smoothness; `depthPct` (0..100) controls how deep into the middle of the image the blend
   * reaches (up to ~48% of the shorter side). `scale` is working pixels per sticker pixel.
   */
  fun fill(
    pixels: IntArray,
    w: Int,
    h: Int,
    gap: BooleanArray,
    mode: String,
    softPx: Float,
    depthPct: Float,
    color: Int,
    scale: Float
  ): IntArray {
    if (mode == "off" || gap.none { it }) return pixels
    val dist = distanceToGap(gap, w, h)
    // Skip the dark/anti-aliased rounding seam so it does not smear into the fill.
    val seed = SEED_PX * scale
    val source = BooleanArray(w * h) { dist[it] < seed }
    val clampedSoft = softPx.coerceIn(0f, 100f)
    val clampedDepth = depthPct.coerceIn(0f, 100f)
    val fill = when (mode) {
      "color" -> IntArray(w * h) { color }
      "extend" -> {
        val smooth = relax(diffuse(pixels, w, h, source), w, h, source, RELAX_PASSES)
        val extRadius = (clampedSoft * 0.25f * scale).roundToInt()
        if (extRadius >= 2) fastBlur(smooth, w, h, extRadius) else smooth
      }
      else -> {
        val base = relax(diffuse(pixels, w, h, source), w, h, source, 4)
        val radius = ((BLUR_PX + clampedSoft * 1.1f + clampedDepth * 0.45f) * scale * 0.5f)
          .roundToInt()
          .coerceAtLeast(1)
        fastBlur(base, w, h, radius)
      }
    }
    val reach = clampedSoft * 1.4f * scale + (clampedDepth / 100f) * min(w, h) * 0.48f
    // Higher softness gently flattens the ramp so the transition dissolves without a visible ring.
    val gamma = 1f - (clampedSoft / 100f) * 0.3f
    val out = pixels.copyOf()
    for (i in out.indices) {
      val t = if (gap[i]) {
        0f
      } else if (reach <= 0f) {
        1f
      } else {
        (dist[i] / reach).coerceIn(0f, 1f)
      }
      if (t >= 1f) continue
      val shaped = if (t <= 0f) 0f else t.pow(gamma)
      // Quintic smootherstep (zero 1st and 2nd derivative at both ends) prevents visible banding.
      val k = shaped * shaped * shaped * (shaped * (shaped * 6f - 15f) + 10f)
      out[i] = mix(fill[i], pixels[i], k)
    }
    return out
  }

  /** Every gap pixel takes the mean of its already-known neighbours, ring by ring from the picture. */
  fun diffuse(pixels: IntArray, w: Int, h: Int, gap: BooleanArray): IntArray {
    val out = pixels.copyOf()
    val known = BooleanArray(w * h) { !gap[it] }
    var frontier = (0 until w * h).filter { gap[it] && hasKnownNeighbour(known, w, h, it) }
    while (frontier.isNotEmpty()) {
      val values = IntArray(frontier.size) { meanOfKnown(out, known, w, h, frontier[it]) }
      frontier.forEachIndexed { n, i ->
        out[i] = values[n]
        known[i] = true
      }
      val next = LinkedHashSet<Int>()
      for (i in frontier) {
        forNeighbours(w, h, i) { j -> if (!known[j]) next.add(j) }
      }
      frontier = next.toList()
    }
    return out
  }

  /**
   * Harmonic Jacobi relaxation inside [mask] so BFS-diffused colours flow smoothly across the
   * corner without diagonal staircase streaks.
   */
  fun relax(pixels: IntArray, w: Int, h: Int, mask: BooleanArray, passes: Int): IntArray {
    if (passes <= 0) return pixels
    val indices = (0 until w * h).filter { mask[it] }
    if (indices.isEmpty()) return pixels
    var cur = pixels.copyOf()
    var next = pixels.copyOf()
    repeat(passes) {
      for (i in indices) {
        val x = i % w
        val y = i / w
        var a = 0
        var r = 0
        var g = 0
        var b = 0
        var n = 0
        if (x > 0) {
          val c = cur[i - 1]
          a += alpha(c)
          r += red(c)
          g += green(c)
          b += blue(c)
          n++
        }
        if (x < w - 1) {
          val c = cur[i + 1]
          a += alpha(c)
          r += red(c)
          g += green(c)
          b += blue(c)
          n++
        }
        if (y > 0) {
          val c = cur[i - w]
          a += alpha(c)
          r += red(c)
          g += green(c)
          b += blue(c)
          n++
        }
        if (y < h - 1) {
          val c = cur[i + w]
          a += alpha(c)
          r += red(c)
          g += green(c)
          b += blue(c)
          n++
        }
        if (n > 0) next[i] = argb(a / n, r / n, g / n, b / n)
      }
      val tmp = cur
      cur = next
      next = tmp
    }
    return cur
  }

  /** Fast Gaussian-approx blur: downsamples large radii so video frames stay smooth and fast. */
  fun fastBlur(pixels: IntArray, w: Int, h: Int, r: Int): IntArray {
    if (r <= 0) return pixels
    val factor = when {
      r > 36 && w >= 32 && h >= 32 -> 4
      r > 12 && w >= 16 && h >= 16 -> 2
      else -> 1
    }
    if (factor == 1) return blur(pixels, w, h, r)
    val sw = (w + factor - 1) / factor
    val sh = (h + factor - 1) / factor
    val small = downsample(pixels, w, h, sw, sh, factor)
    val blurred = blur(small, sw, sh, (r / factor).coerceAtLeast(1))
    return upsampleBilinear(blurred, sw, sh, w, h)
  }

  /** Three box blur passes in both directions (radius `r`), edges clamped. */
  fun blur(pixels: IntArray, w: Int, h: Int, r: Int): IntArray {
    val ch = Array(4) { c -> FloatArray(w * h) { channel(pixels[it], c).toFloat() } }
    val tmp = FloatArray(w * h)
    repeat(3) {
      for (c in ch) {
        boxPass(c, tmp, w, h, r, horizontal = true)
        boxPass(tmp, c, w, h, r, horizontal = false)
      }
    }
    return IntArray(w * h) {
      argb(
        ch[0][it].roundToInt().coerceIn(0, 255),
        ch[1][it].roundToInt().coerceIn(0, 255),
        ch[2][it].roundToInt().coerceIn(0, 255),
        ch[3][it].roundToInt().coerceIn(0, 255)
      )
    }
  }

  /** Approximate distance of each pixel to the nearest gap pixel (two-pass chamfer 1 / 1.414). */
  fun distanceToGap(gap: BooleanArray, w: Int, h: Int): FloatArray {
    val far = (w + h).toFloat()
    val d = FloatArray(w * h) { if (gap[it]) 0f else far }
    for (y in 0 until h) {
      for (x in 0 until w) {
        val i = y * w + x
        var v = d[i]
        if (x > 0) v = minOf(v, d[i - 1] + 1f)
        if (y > 0) v = minOf(v, d[i - w] + 1f)
        if (x > 0 && y > 0) v = minOf(v, d[i - w - 1] + DIAG)
        if (x < w - 1 && y > 0) v = minOf(v, d[i - w + 1] + DIAG)
        d[i] = v
      }
    }
    for (y in h - 1 downTo 0) {
      for (x in w - 1 downTo 0) {
        val i = y * w + x
        var v = d[i]
        if (x < w - 1) v = minOf(v, d[i + 1] + 1f)
        if (y < h - 1) v = minOf(v, d[i + w] + 1f)
        if (x < w - 1 && y < h - 1) v = minOf(v, d[i + w + 1] + DIAG)
        if (x > 0 && y < h - 1) v = minOf(v, d[i + w - 1] + DIAG)
        d[i] = v
      }
    }
    return d
  }

  /** Mixes `a` towards `b` by `t` (0 = a, 1 = b), all four channels. */
  fun mix(a: Int, b: Int, t: Float): Int {
    fun ch(x: Int, y: Int) = (x + (y - x) * t).roundToInt().coerceIn(0, 255)
    return argb(ch(alpha(a), alpha(b)), ch(red(a), red(b)), ch(green(a), green(b)), ch(blue(a), blue(b)))
  }

  private fun downsample(pixels: IntArray, w: Int, h: Int, sw: Int, sh: Int, factor: Int): IntArray {
    val out = IntArray(sw * sh)
    for (sy in 0 until sh) {
      val y0 = sy * factor
      val y1 = min(h, y0 + factor)
      for (sx in 0 until sw) {
        val x0 = sx * factor
        val x1 = min(w, x0 + factor)
        var a = 0
        var r = 0
        var g = 0
        var b = 0
        var n = 0
        for (y in y0 until y1) {
          val row = y * w
          for (x in x0 until x1) {
            val c = pixels[row + x]
            a += alpha(c)
            r += red(c)
            g += green(c)
            b += blue(c)
            n++
          }
        }
        out[sy * sw + sx] = argb(a / n, r / n, g / n, b / n)
      }
    }
    return out
  }

  private fun upsampleBilinear(src: IntArray, sw: Int, sh: Int, w: Int, h: Int): IntArray {
    val out = IntArray(w * h)
    val sxScale = if (w > 1) (sw - 1).toFloat() / (w - 1) else 0f
    val syScale = if (h > 1) (sh - 1).toFloat() / (h - 1) else 0f
    for (y in 0 until h) {
      val fy = y * syScale
      val y0 = fy.toInt().coerceIn(0, sh - 1)
      val y1 = (y0 + 1).coerceAtMost(sh - 1)
      val wy = fy - y0
      val row0 = y0 * sw
      val row1 = y1 * sw
      val dstRow = y * w
      for (x in 0 until w) {
        val fx = x * sxScale
        val x0 = fx.toInt().coerceIn(0, sw - 1)
        val x1 = (x0 + 1).coerceAtMost(sw - 1)
        val wx = fx - x0
        val top = mix(src[row0 + x0], src[row0 + x1], wx)
        val bot = mix(src[row1 + x0], src[row1 + x1], wx)
        out[dstRow + x] = mix(top, bot, wy)
      }
    }
    return out
  }

  private fun channel(c: Int, n: Int) = when (n) {
    0 -> alpha(c)
    1 -> red(c)
    2 -> green(c)
    else -> blue(c)
  }

  private fun boxPass(src: FloatArray, dst: FloatArray, w: Int, h: Int, r: Int, horizontal: Boolean) {
    val lines = if (horizontal) h else w
    val len = if (horizontal) w else h
    val norm = 1f / (2 * r + 1)
    for (line in 0 until lines) {
      fun at(i: Int): Float {
        val k = i.coerceIn(0, len - 1)
        return if (horizontal) src[line * w + k] else src[k * w + line]
      }
      var sum = 0f
      for (i in -r..r) sum += at(i)
      for (i in 0 until len) {
        if (horizontal) dst[line * w + i] = sum * norm else dst[i * w + line] = sum * norm
        sum += at(i + r + 1) - at(i - r)
      }
    }
  }

  private inline fun forNeighbours(w: Int, h: Int, i: Int, block: (Int) -> Unit) {
    val x = i % w
    val y = i / w
    for (dy in -1..1) {
      for (dx in -1..1) {
        if (dx == 0 && dy == 0) continue
        val nx = x + dx
        val ny = y + dy
        if (nx in 0 until w && ny in 0 until h) block(ny * w + nx)
      }
    }
  }

  private fun hasKnownNeighbour(known: BooleanArray, w: Int, h: Int, i: Int): Boolean {
    var found = false
    forNeighbours(w, h, i) { j -> if (known[j]) found = true }
    return found
  }

  private fun meanOfKnown(pixels: IntArray, known: BooleanArray, w: Int, h: Int, i: Int): Int {
    var n = 0
    var a = 0
    var r = 0
    var g = 0
    var b = 0
    forNeighbours(w, h, i) { j ->
      if (known[j]) {
        val c = pixels[j]
        a += alpha(c)
        r += red(c)
        g += green(c)
        b += blue(c)
        n++
      }
    }
    return if (n == 0) pixels[i] else argb(a / n, r / n, g / n, b / n)
  }

  private const val DIAG = 1.4142135f
}
