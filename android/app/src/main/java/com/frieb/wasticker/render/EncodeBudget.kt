package com.frieb.wasticker.render

import com.frieb.wasticker.render.StickerGeometry.AnimPreset

/**
 * Picks WebP qualities so a sticker fits WhatsApp's size limit with as few encodes as possible:
 * a rough size model for animated presets (one probe encode, then jump to the preset that should
 * fit, or up to a sharper one when there is room), and a search for the best static quality.
 * Pure Kotlin, covered by JUnit; every guess is checked by a real encode.
 */
internal object EncodeBudget {

  /** Sharper attempts tried after the first one when it left room under the limit. */
  val SHARPER = listOf(88, 82)

  /** First guess of a quality that fits a crowded sticker is kept below this share of the limit. */
  private const val JUMP_MARGIN = 0.95

  /** A sharper attempt is only tried when its estimate stays below this share of the limit. */
  private const val SHARPER_MARGIN = 0.9

  // Relative size of a lossy WebP frame by quality (q 74 = 1), measured roughly on stickers.
  private val SIZE_BY_QUALITY = listOf(
    18 to 0.42, 26 to 0.50, 30 to 0.54, 34 to 0.58, 38 to 0.62,
    44 to 0.68, 58 to 0.82, 74 to 1.0, 82 to 1.15, 88 to 1.32, 95 to 1.6
  )

  /** Relative bytes of a frame at [quality] (interpolated). */
  fun sizeFactor(quality: Int): Double {
    val table = SIZE_BY_QUALITY
    if (quality <= table.first().first) return table.first().second
    if (quality >= table.last().first) return table.last().second
    val hi = table.indexOfFirst { it.first >= quality }
    val (q1, f1) = table[hi - 1]
    val (q2, f2) = table[hi]
    return f1 + (f2 - f1) * (quality - q1).toDouble() / (q2 - q1)
  }

  /** Expected bytes at [quality] with [frames] frames, from a real encode of [probeBytes]. */
  fun estimate(probeBytes: Int, probeQuality: Int, probeFrames: Int, quality: Int, frames: Int): Double =
    probeBytes * (sizeFactor(quality) / sizeFactor(probeQuality)) * (frames.toDouble() / probeFrames.coerceAtLeast(1))

  /**
   * After the first preset came out at [probeBytes] (too big): index of the first later preset
   * expected to fit [limit]. [framesFor] gives the frame count a preset keeps.
   */
  fun firstLikelyFit(
    presets: List<AnimPreset>,
    probeBytes: Int,
    probeFrames: Int,
    limit: Int,
    framesFor: (AnimPreset) -> Int
  ): Int {
    val probe = presets.first()
    for (i in 1 until presets.size) {
      val p = presets[i]
      val est = estimate(probeBytes, probe.quality, probeFrames, p.quality, framesFor(p))
      if (est <= limit * JUMP_MARGIN) return i
    }
    return presets.lastIndex
  }

  /** The sharpest of [SHARPER] expected to fit when the first preset came out at [probeBytes]; null = none. */
  fun sharperQuality(probeBytes: Int, probeQuality: Int, limit: Int): Int? =
    SHARPER.firstOrNull { q ->
      q > probeQuality && estimate(probeBytes, probeQuality, 1, q, 1) <= limit * SHARPER_MARGIN
    }

  /**
   * Highest quality in [low]..[high] for which [fits] holds (sizes shrink with quality), by
   * halving; null when even [low] does not fit.
   */
  fun highestFitting(low: Int, high: Int, fits: (Int) -> Boolean): Int? {
    if (fits(high)) return high
    if (!fits(low)) return null
    var ok = low
    var bad = high
    while (bad - ok > 2) {
      val mid = (ok + bad) / 2
      if (fits(mid)) ok = mid else bad = mid
    }
    return ok
  }
}
