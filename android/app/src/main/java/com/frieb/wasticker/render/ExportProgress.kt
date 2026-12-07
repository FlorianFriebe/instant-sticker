package com.frieb.wasticker.render

/**
 * Progress of an animated export, for the ring in "Sticker wird erstellt".
 * [phase] is "read", "crop", "encode" or "shrink" (a smaller retry); [done]
 * and [total] count frames in that phase.
 */
fun interface ExportProgress {
  fun report(fraction: Float, phase: String, done: Int, total: Int)

  companion object {
    // Reading video frames (one seek per frame) is the slowest step, so it
    // gets the largest share; without it the ring sat at 0 for seconds.
    private const val READ_END = 0.35f
    private const val CROP_END = 0.55f
    private const val ENCODE_END = 0.92f
    private const val SHRINK_END = 0.98f

    /** Reading source frames fills 0–35 %. */
    fun readFraction(done: Int, total: Int): Float = READ_END * part(done, total)

    /** Cropping fills 35–55 %. */
    fun cropFraction(done: Int, total: Int): Float =
      READ_END + (CROP_END - READ_END) * part(done, total)

    /**
     * The first encode fills 55–92 %; each smaller retry ([attempt] ≥ 1) moves
     * on within 92–98 %, so the ring never runs backwards.
     */
    fun encodeFraction(attempt: Int, done: Int, total: Int): Float {
      if (attempt == 0) return CROP_END + (ENCODE_END - CROP_END) * part(done, total)
      val from = ENCODE_END + (SHRINK_END - ENCODE_END) * (1f - 1f / attempt)
      val to = ENCODE_END + (SHRINK_END - ENCODE_END) * (1f - 1f / (attempt + 1))
      return from + (to - from) * part(done, total)
    }

    private fun part(done: Int, total: Int): Float =
      if (total <= 0) 1f else (done.toFloat() / total).coerceIn(0f, 1f)
  }
}
