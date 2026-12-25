package com.frieb.wasticker.media

/**
 * Shrinks the crop of one frame to a small grid of average colours, the fingerprint [LoopFinder]
 * compares. Averages over several pixels per cell, so video noise mostly cancels out.
 */
internal object FrameGrid {

  /** Cells per side. */
  const val SIZE = 16

  /** Pixels read per cell and side. */
  const val PER_CELL = 3

  /** Part of the upright picture, each from 0 to 1. */
  data class Crop(val x: Float, val y: Float, val width: Float, val height: Float)

  /**
   * The grid of [crop] in a frame stored as [w]×[h] pixels that is shown turned clockwise by
   * [rotation] degrees. [pixel] returns the ARGB colour at a stored position.
   */
  inline fun cells(w: Int, h: Int, rotation: Int, crop: Crop, pixel: (x: Int, y: Int) -> Int): IntArray {
    val out = IntArray(SIZE * SIZE)
    val points = SIZE * PER_CELL
    for (cell in out.indices) {
      var r = 0
      var g = 0
      var b = 0
      for (i in 0 until PER_CELL * PER_CELL) {
        val gx = (cell % SIZE) * PER_CELL + i % PER_CELL
        val gy = (cell / SIZE) * PER_CELL + i / PER_CELL
        val dx = crop.x + crop.width * (gx + 0.5f) / points
        val dy = crop.y + crop.height * (gy + 0.5f) / points
        val sx: Float
        val sy: Float
        when (((rotation % 360) + 360) % 360) {
          90 -> {
            sx = dy
            sy = 1f - dx
          }
          180 -> {
            sx = 1f - dx
            sy = 1f - dy
          }
          270 -> {
            sx = 1f - dy
            sy = dx
          }
          else -> {
            sx = dx
            sy = dy
          }
        }
        val c = pixel((sx * w).toInt().coerceIn(0, w - 1), (sy * h).toInt().coerceIn(0, h - 1))
        r += (c shr 16) and 0xFF
        g += (c shr 8) and 0xFF
        b += c and 0xFF
      }
      val n = PER_CELL * PER_CELL
      out[cell] = (0xFF shl 24) or (mean(r, n) shl 16) or (mean(g, n) shl 8) or mean(b, n)
    }
    return out
  }

  fun mean(sum: Int, n: Int): Int = (sum + n / 2) / n
}
