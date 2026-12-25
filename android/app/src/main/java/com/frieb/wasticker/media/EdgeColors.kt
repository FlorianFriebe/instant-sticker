/** Takes the old background's colour out of the soft edge of a cut-out, so no coloured fringe stays. */
package com.frieb.wasticker.media

import com.frieb.wasticker.render.OutlineField
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * A half-transparent edge pixel of a photo mixes subject and background. The colours of both are
 * estimated from their surroundings on a small copy (blur fusion), then the background's share is
 * taken out of each edge pixel. Fully opaque and fully clear pixels stay untouched. Pure.
 */
object EdgeColors {
  private const val GRID = 384
  private const val WIDE = 0.045f
  private const val NEAR = 0.012f
  private const val EPS = 1e-3f

  /** Corrects the colours of [argb] ([width]×[height], alpha = the final mask, colours = the photo) in place. */
  fun apply(argb: IntArray, width: Int, height: Int) {
    if (width <= 1 || height <= 1 || argb.size < width * height) return
    if (argb.none { (it ushr 24) in 1..254 }) return
    val small = Small.of(argb, width, height)
    small.estimate()
    for (y in 0 until height) {
      for (x in 0 until width) {
        val i = y * width + x
        val px = argb[i]
        val a8 = px ushr 24
        if (a8 == 0 || a8 == 255) continue
        val a = a8 / 255f
        val at = small.cell(x, y)
        var rgb = 0
        for (c in 0..2) {
          val shift = 16 - 8 * c
          val seen = ((px shr shift) and 0xFF) / 255f
          val f = small.sample(small.fore[c], at)
          val b = small.sample(small.back[c], at)
          val clean = f + a * (seen - a * f - (1f - a) * b)
          rgb = rgb or ((clean.coerceIn(0f, 1f) * 255f).roundToInt() shl shift)
        }
        argb[i] = (a8 shl 24) or rgb
      }
    }
  }

  /** Position between four cells of the small copy: index of the first one and the two weights. */
  private class Spot(val index: Int, val right: Int, val down: Int, val fx: Float, val fy: Float)

  private class Small(val step: Int, val w: Int, val h: Int) {
    val alpha = FloatArray(w * h)
    val color = Array(3) { FloatArray(w * h) }
    var fore = Array(3) { FloatArray(0) }
    var back = Array(3) { FloatArray(0) }

    fun cell(x: Int, y: Int): Spot {
      val gx = ((x + 0.5f) / step - 0.5f).coerceIn(0f, w - 1f)
      val gy = ((y + 0.5f) / step - 0.5f).coerceIn(0f, h - 1f)
      val ix = gx.toInt()
      val iy = gy.toInt()
      return Spot(iy * w + ix, if (ix < w - 1) 1 else 0, if (iy < h - 1) w else 0, gx - ix, gy - iy)
    }

    fun sample(values: FloatArray, at: Spot): Float {
      val top = values[at.index] * (1f - at.fx) + values[at.index + at.right] * at.fx
      val low = at.index + at.down
      return top * (1f - at.fy) + (values[low] * (1f - at.fx) + values[low + at.right] * at.fx) * at.fy
    }

    fun estimate() {
      val rest = FloatArray(alpha.size) { 1f - alpha[it] }
      val wide = max(2, (max(w, h) * WIDE).roundToInt())
      val near = max(3, (max(w, h) * NEAR).roundToInt())
      val wideFore = Array(3) { average(color[it], alpha, wide) }
      val wideBack = Array(3) { average(color[it], rest, wide) }
      fore = Array(3) { c ->
        val local = FloatArray(alpha.size) { i ->
          val a = alpha[i]
          val f = wideFore[c][i]
          (f + a * (color[c][i] - a * f - (1f - a) * wideBack[c][i])).coerceIn(0f, 1f)
        }
        average(local, sure(alpha), near, wideFore[c])
      }
      back = Array(3) { c -> average(color[c], sure(rest), near, wideBack[c]) }
    }

    /** Pixels that are almost only subject (or background) count far more than mixed ones. */
    private fun sure(share: FloatArray) = FloatArray(share.size) { share[it] * share[it] * share[it] }

    /** [values] averaged over [r] cells, weighted by [weight]; [fallback] where nothing weighs. */
    private fun average(values: FloatArray, weight: FloatArray, r: Int, fallback: FloatArray = values): FloatArray {
      val sum = FloatArray(values.size) { values[it] * weight[it] }
      val total = weight.copyOf()
      OutlineField.boxBlur(sum, w, h, r)
      OutlineField.boxBlur(total, w, h, r)
      return FloatArray(values.size) { if (total[it] > EPS) sum[it] / total[it] else fallback[it] }
    }

    companion object {
      fun of(argb: IntArray, width: Int, height: Int): Small {
        val step = (max(width, height) + GRID - 1) / GRID
        val small = Small(step, (width + step - 1) / step, (height + step - 1) / step)
        val count = IntArray(small.w * small.h)
        for (y in 0 until height) {
          val row = (y / step) * small.w
          for (x in 0 until width) {
            val px = argb[y * width + x]
            val cell = row + x / step
            count[cell]++
            small.alpha[cell] += (px ushr 24).toFloat()
            for (c in 0..2) small.color[c][cell] += ((px shr (16 - 8 * c)) and 0xFF).toFloat()
          }
        }
        for (i in count.indices) {
          val scale = 1f / (255f * count[i])
          small.alpha[i] *= scale
          for (c in 0..2) small.color[c][i] *= scale
        }
        return small
      }
    }
  }
}
