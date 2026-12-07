package com.frieb.wasticker.render

/**
 * The 256 colours of a shared GIF, chosen for that sticker (median cut over all its frames)
 * instead of one fixed palette, plus how each pixel maps to them. Soft edges (rounded corners,
 * outlines) are blended onto white where they are mostly opaque, so the one-bit GIF edge is not
 * jagged. Pure Kotlin, covered by JUnit.
 */
internal class GifPalette private constructor(
  /** 0xRRGGBB for indices 0 until [TRANSPARENT]. */
  val colors: IntArray,
  /** Nearest palette index for every 5-bit-per-channel colour. */
  private val lookup: ByteArray
) {

  /** Palette index of one ARGB pixel at (x, y); a light ordered dither hides banding without flicker. */
  fun indexOf(argb: Int, x: Int, y: Int): Int {
    val rgb = matte(argb)
    if (rgb < 0) return TRANSPARENT
    val d = BAYER[(y and 3) * 4 + (x and 3)] - 7.5f // −7.5 … 7.5
    fun ch(shift: Int): Int = (((rgb shr shift) and 0xFF) + (d * DITHER).toInt()).coerceIn(0, 255) shr 3
    return lookup[(ch(16) shl 10) or (ch(8) shl 5) or ch(0)].toInt() and 0xFF
  }

  companion object {
    const val TRANSPARENT = 255
    const val MAX_COLORS = 255

    /** Below this alpha a pixel is see-through; above it, it is blended onto white. */
    private const val ALPHA_CUT = 96

    /** Dither strength in 8-bit levels per Bayer step (±~4 levels). */
    private const val DITHER = 0.55f

    /** Pixels looked at to choose the colours; more are skipped evenly. */
    private const val SAMPLE_LIMIT = 1_500_000

    private val BAYER = intArrayOf(0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5)

    /** 0xRRGGBB of [argb] on white, or −1 when it is (nearly) transparent. */
    fun matte(argb: Int): Int {
      val a = argb ushr 24
      if (a < ALPHA_CUT) return -1
      if (a == 255) return argb and 0xFFFFFF
      fun ch(shift: Int): Int {
        val c = (argb shr shift) and 0xFF
        return (c * a + 255 * (255 - a)) / 255
      }
      return (ch(16) shl 16) or (ch(8) shl 8) or ch(0)
    }

    /** A palette for [frames] (ARGB pixels each). */
    fun build(frames: List<IntArray>): GifPalette {
      val hist = IntArray(32768)
      val total = frames.sumOf { it.size }.coerceAtLeast(1)
      val step = (total / SAMPLE_LIMIT).coerceAtLeast(1)
      for (frame in frames) {
        var i = 0
        while (i < frame.size) {
          val rgb = matte(frame[i])
          if (rgb >= 0) hist[bin(rgb)]++
          i += step
        }
      }
      val colors = medianCut(hist)
      return GifPalette(colors, nearestTable(colors))
    }

    private fun bin(rgb: Int): Int =
      (((rgb shr 19) and 31) shl 10) or (((rgb shr 11) and 31) shl 5) or ((rgb shr 3) and 31)

    private fun r(bin: Int) = (bin shr 10) and 31
    private fun g(bin: Int) = (bin shr 5) and 31
    private fun b(bin: Int) = bin and 31

    private class Box(val bins: IntArray, val hist: IntArray) {
      val count = bins.sumOf { hist[it].toLong() }
      private fun range(f: (Int) -> Int): Int = bins.maxOf(f) - bins.minOf(f)
      val ranges = intArrayOf(range(::r), range(::g), range(::b))
      val splittable get() = bins.size > 1 && ranges.max() > 0
    }

    private fun medianCut(hist: IntArray): IntArray {
      val used = hist.indices.filter { hist[it] > 0 }.toIntArray()
      if (used.isEmpty()) return intArrayOf(0xFFFFFF)
      val boxes = mutableListOf(Box(used, hist))
      while (boxes.size < MAX_COLORS) {
        // Split the busiest box that still has more than one colour, along its longest side.
        val box = boxes.filter { it.splittable }.maxByOrNull { it.count * (it.ranges.max() + 1) } ?: break
        val axis = box.ranges.indices.maxBy { box.ranges[it] }
        val key: (Int) -> Int = when (axis) {
          0 -> ::r
          1 -> ::g
          else -> ::b
        }
        val sorted = box.bins.sortedBy(key).toIntArray()
        var acc = 0L
        var cut = 1
        for (i in sorted.indices) {
          acc += hist[sorted[i]]
          if (acc * 2 >= box.count) {
            cut = (i + 1).coerceIn(1, sorted.size - 1)
            break
          }
        }
        boxes.remove(box)
        boxes.add(Box(sorted.copyOfRange(0, cut), hist))
        boxes.add(Box(sorted.copyOfRange(cut, sorted.size), hist))
      }
      return IntArray(boxes.size) { i ->
        val box = boxes[i]
        var rs = 0L
        var gs = 0L
        var bs = 0L
        var n = 0L
        for (bn in box.bins) {
          val c = hist[bn].toLong()
          rs += (r(bn) * 8 + 4) * c
          gs += (g(bn) * 8 + 4) * c
          bs += (b(bn) * 8 + 4) * c
          n += c
        }
        val m = n.coerceAtLeast(1)
        ((rs / m).toInt() shl 16) or ((gs / m).toInt() shl 8) or (bs / m).toInt()
      }
    }

    private fun nearestTable(colors: IntArray): ByteArray {
      val pr = IntArray(colors.size) { (colors[it] shr 16) and 0xFF }
      val pg = IntArray(colors.size) { (colors[it] shr 8) and 0xFF }
      val pb = IntArray(colors.size) { colors[it] and 0xFF }
      return ByteArray(32768) { bin ->
        val cr = r(bin) * 8 + 4
        val cg = g(bin) * 8 + 4
        val cb = b(bin) * 8 + 4
        var best = 0
        var bestD = Int.MAX_VALUE
        for (i in colors.indices) {
          val dr = cr - pr[i]
          val dg = cg - pg[i]
          val db = cb - pb[i]
          // Weighted like the eye: green counts most, blue least.
          val dist = 3 * dr * dr + 4 * dg * dg + 2 * db * db
          if (dist < bestD) {
            bestD = dist
            best = i
          }
        }
        best.toByte()
      }
    }
  }
}
