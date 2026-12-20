/** Finds the empty wedges of rounded source pictures and empty side strips inside a crop (#316). */
package com.frieb.wasticker.render

import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sqrt

/**
 * Pure pixel logic on ARGB IntArrays (no Android classes, so it runs in plain JUnit).
 * Corner bits go clockwise from top left (0 TL, 1 TR, 2 BR, 3 BL); sides are top, right,
 * bottom, left.
 */
internal object CornerGaps {
  /** What the detection found: corner bit mask, side strips and the mean colour along the gaps. */
  data class Found(val corners: Int, val sides: Boolean, val edgeColor: Int)

  /** Colour distance (largest channel difference, alpha included). */
  fun distance(a: Int, b: Int): Int = maxOf(
    abs(alpha(a) - alpha(b)),
    abs(red(a) - red(b)),
    abs(green(a) - green(b)),
    abs(blue(a) - blue(b))
  )

  fun alpha(c: Int) = (c ushr 24) and 0xff
  fun red(c: Int) = (c shr 16) and 0xff
  fun green(c: Int) = (c shr 8) and 0xff
  fun blue(c: Int) = c and 0xff
  fun argb(a: Int, r: Int, g: Int, b: Int) = (a shl 24) or (r shl 16) or (g shl 8) or b

  /** Radius of the picture's rounding at `corner`, measured along both crop edges, or null. */
  fun cornerRadius(pixels: IntArray, w: Int, h: Int, corner: Int): Float? {
    val limit = min(w, h) / 4
    if (limit < 4) return null
    val at = cornerReader(pixels, w, h, corner)
    val background = at(0, 0)
    fun edge(horizontal: Boolean): Int? = (2 until limit).firstOrNull { d ->
      (0..2).all { o -> distance(background, if (horizontal) at(d + o, 0) else at(0, d + o)) > EDGE_STEP }
    }
    val rx = edge(true)
    val ry = edge(false)
    if (rx != null && ry != null && abs(rx - ry) <= maxOf(4, min(rx, ry) / 3)) {
      val r = (rx + ry) / 2f
      // The picture must really be round there: the diagonal just inside the arc is not background.
      val diagonal = (r * (1f - 0.7071068f)).roundToInt().coerceAtLeast(1)
      val inset = maxOf(4, (r * 0.12f).roundToInt())
      if (distance(background, at(diagonal + inset, diagonal + inset)) > EDGE_STEP) return r
    }
    // A dark or pale picture edge can match the backdrop even though the rounding itself is
    // visible. Measure the same circular arc on three interior rays before rejecting this corner.
    return interiorRadius(at, background, limit)
  }

  private fun interiorRadius(at: (Int, Int) -> Int, background: Int, limit: Int): Float? {
    fun estimate(dx: Int, dy: Int): Float? {
      // Intersection of ray (dx*d, dy*d) with a circle centred at (r, r).
      val factor = dx + dy + sqrt(2f * dx * dy)
      val end = (limit / factor).toInt() + 1
      for (d in 2..end) {
        if ((0..2).all { o -> distance(background, at((d + o) * dx, (d + o) * dy)) > EDGE_STEP }) {
          val outside = (d * 0.6f).toInt().coerceAtLeast(1)
          if (distance(background, at(outside * dx, outside * dy)) > SIDE_STEP) return null
          return d * factor
        }
      }
      return null
    }

    val radii = listOf(
      estimate(1, 1) ?: return null,
      estimate(2, 1) ?: return null,
      estimate(1, 2) ?: return null
    ).sorted()
    val r = radii[1]
    if (r < 8f || r > limit || radii[2] - radii[0] > maxOf(5f, r * 0.2f)) return null
    // Require consistent background outside the arc and a clear picture inside. Do not
    // turn a single colour transition or an arbitrarily textured corner into a fill region.
    val half = (r * 0.5f).roundToInt()
    if (distance(background, at(half, 0)) > SIDE_STEP ||
      distance(background, at(0, half)) > SIDE_STEP ||
      distance(background, at(half, half)) <= EDGE_STEP
    ) {
      return null
    }
    return r
  }

  /** Width of an even strip of one colour along `side`, or 0 when there is none. */
  fun sideStrip(pixels: IntArray, w: Int, h: Int, side: Int): Int {
    val horizontal = side == 0 || side == 2
    val length = if (horizontal) w else h
    val depth = if (horizontal) h else w
    val limit = min(w, h) / 6
    if (limit < 3) return 0
    fun pixel(line: Int, i: Int): Int = when (side) {
      0 -> pixels[line * w + i]
      1 -> pixels[i * w + (w - 1 - line)]
      2 -> pixels[(h - 1 - line) * w + i]
      else -> pixels[i * w + line]
    }
    val first = pixel(0, length / 2)
    fun even(line: Int): Boolean {
      var misses = 0
      for (i in 0 until length) if (distance(pixel(line, i), first) > SIDE_STEP) misses++
      return misses * 50 <= length
    }
    var k = 0
    while (k < limit && k < depth && even(k)) k++
    return if (k in 2 until limit) k else 0
  }

  /**
   * Gap mask (1 = to fill) for the chosen corners and, with `sides`, the side strips.
   * The soft seam of the source rounding is counted as gap too. When [fallbackCorners] is true
   * (user dialed depth into the middle), selected corners without a detected wedge still seed
   * their corner vertex so the blend smoothly reaches inward even on noisy video frames.
   */
  fun mask(
    pixels: IntArray,
    w: Int,
    h: Int,
    corners: Int,
    sides: Boolean,
    fallbackCorners: Boolean = false
  ): BooleanArray {
    val gap = BooleanArray(w * h)
    for (corner in 0..3) {
      if ((corners and (1 shl corner)) == 0) continue
      if (alpha(pixels[cornerIndex(w, h, corner, 0, 0)]) < 255) {
        transparentGap(pixels, w, h, corner, gap)
        continue
      }
      val r = cornerRadius(pixels, w, h, corner)
      if (r == null) {
        if (fallbackCorners && w > 0 && h > 0) {
          gap[cornerIndex(w, h, corner, 0, 0)] = true
        }
        continue
      }
      val bound = (r + 2).roundToInt().coerceAtMost(min(w, h))
      for (y in 0 until bound) {
        for (x in 0 until bound) {
          if (x > r || y > r) continue
          // Everything outside the arc, plus the soft seam of the source rounding.
          if (hypot(r - x - 0.5f, r - y - 0.5f) > r - SEAM_PX) gap[cornerIndex(w, h, corner, x, y)] = true
        }
      }
    }
    if (sides) {
      for (side in 0..3) {
        val k = sideStrip(pixels, w, h, side)
        if (k == 0) continue
        for (line in 0..k) {
          when (side) {
            0 -> for (x in 0 until w) gap[line * w + x] = true
            1 -> for (y in 0 until h) gap[y * w + (w - 1 - line)] = true
            2 -> for (x in 0 until w) gap[(h - 1 - line) * w + x] = true
            else -> for (y in 0 until h) gap[y * w + line] = true
          }
        }
      }
    }
    return gap
  }

  /** Flood only edge-connected transparency; the opaque picture remains untouched. */
  private fun transparentGap(pixels: IntArray, w: Int, h: Int, corner: Int, gap: BooleanArray) {
    val start = cornerIndex(w, h, corner, 0, 0)
    if (gap[start]) return
    val queue = IntArray(w * h)
    var head = 0
    var tail = 0
    fun add(i: Int) {
      if (!gap[i] && alpha(pixels[i]) < 255) {
        gap[i] = true
        queue[tail++] = i
      }
    }
    add(start)
    while (head < tail) {
      val i = queue[head++]
      if (i % w > 0) add(i - 1)
      if (i % w < w - 1) add(i + 1)
      if (i >= w) add(i - w)
      if (i < w * (h - 1)) add(i + w)
    }
  }

  /** Corners with a rounded wedge, side strips and the mean picture colour next to them. */
  fun detect(pixels: IntArray, w: Int, h: Int): Found {
    val corners = (0..3).fold(0) { acc, c ->
      val transparent = alpha(pixels[cornerIndex(w, h, c, 0, 0)]) < 255
      if (transparent || cornerRadius(pixels, w, h, c) != null) acc or (1 shl c) else acc
    }
    val sides = (0..3).any { sideStrip(pixels, w, h, it) > 0 }
    return Found(corners, sides, edgeColor(pixels, w, h, mask(pixels, w, h, corners, true)))
  }

  /** Mean colour of the picture pixels touching the gap (the whole outer edge when there is none). */
  fun edgeColor(pixels: IntArray, w: Int, h: Int, gap: BooleanArray): Int {
    var n = 0
    val sum = LongArray(4)
    fun add(c: Int) {
      sum[0] += alpha(c).toLong()
      sum[1] += red(c).toLong()
      sum[2] += green(c).toLong()
      sum[3] += blue(c).toLong()
      n++
    }
    for (y in 0 until h) {
      for (x in 0 until w) {
        val i = y * w + x
        if (gap[i]) continue
        val touches = (x > 0 && gap[i - 1]) ||
          (x < w - 1 && gap[i + 1]) ||
          (y > 0 && gap[i - w]) ||
          (y < h - 1 && gap[i + w])
        if (touches) add(pixels[i])
      }
    }
    if (n == 0) {
      for (x in 0 until w) {
        add(pixels[x])
        add(pixels[(h - 1) * w + x])
      }
    }
    return argb(
      (sum[0] / n).toInt(),
      (sum[1] / n).toInt(),
      (sum[2] / n).toInt(),
      (sum[3] / n).toInt()
    )
  }

  private fun cornerIndex(w: Int, h: Int, corner: Int, x: Int, y: Int): Int {
    val px = if (corner == 1 || corner == 2) w - 1 - x else x
    val py = if (corner >= 2) h - 1 - y else y
    return py * w + px
  }

  private fun cornerReader(pixels: IntArray, w: Int, h: Int, corner: Int): (Int, Int) -> Int = { x, y ->
    pixels[cornerIndex(w, h, corner, x.coerceIn(0, w - 1), y.coerceIn(0, h - 1))]
  }

  private const val EDGE_STEP = 32

  /** Width of the blended seam along a rounded corner that counts as gap. */
  private const val SEAM_PX = 2.5f
  private const val SIDE_STEP = 24
}
