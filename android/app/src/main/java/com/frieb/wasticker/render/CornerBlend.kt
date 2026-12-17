/** Fills a gap mask with Verlauf, Weiterziehen or one colour and blends it softly into the picture (#316). */
package com.frieb.wasticker.render

import com.frieb.wasticker.render.CornerGaps.alpha
import com.frieb.wasticker.render.CornerGaps.argb
import com.frieb.wasticker.render.CornerGaps.blue
import com.frieb.wasticker.render.CornerGaps.green
import com.frieb.wasticker.render.CornerGaps.red
import kotlin.math.roundToInt

/** Pure pixel logic on ARGB IntArrays, testable in plain JUnit. */
internal object CornerBlend {
  /** Verlauf: blur radius on the 512-px sticker (three box passes, roughly a Gaussian). */
  const val BLUR_PX = 22f

  /** Pixels this close to the gap do not feed the fill (sticker pixels). */
  private const val SEED_PX = 6f

  /**
   * Returns `pixels` with the gap filled. `softPx` and the blur are in sticker pixels; `scale` is
   * working pixels per sticker pixel. The picture keeps full weight `softPx` away from the gap and
   * fades towards the fill on the way in; inside the gap only the fill shows.
   */
  fun fill(
    pixels: IntArray,
    w: Int,
    h: Int,
    gap: BooleanArray,
    mode: String,
    softPx: Float,
    color: Int,
    scale: Float
  ): IntArray {
    if (mode == "off" || gap.none { it }) return pixels
    val dist = distanceToGap(gap, w, h)
    // The fill grows from pixels a little away from the gap: the seam of a scaled-up rounding is
    // still dark and would smear into the whole wedge.
    val seed = SEED_PX * scale
    val source = BooleanArray(w * h) { dist[it] < seed }
    val fill = when (mode) {
      "color" -> IntArray(w * h) { color }
      "extend" -> diffuse(pixels, w, h, source)
      else -> blur(diffuse(pixels, w, h, source), w, h, (BLUR_PX * scale / 2f).roundToInt().coerceAtLeast(1))
    }
    val soft = softPx * scale
    val out = pixels.copyOf()
    for (i in out.indices) {
      val t = if (gap[i]) {
        0f
      } else if (soft <= 0f) {
        1f
      } else {
        (dist[i] / soft).coerceIn(0f, 1f)
      }
      if (t >= 1f) continue
      val k = t * t * (3f - 2f * t)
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
