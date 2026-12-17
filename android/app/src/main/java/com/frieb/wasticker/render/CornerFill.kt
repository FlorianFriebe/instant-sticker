/** Fills the empty wedges of rounded source pictures (and empty side strips) inside the crop (#316). */
package com.frieb.wasticker.render

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import kotlin.math.roundToInt

object CornerFill {
  /**
   * `mode`: "off", "blur" (Verlauf), "extend" (Weiterziehen) or "color". `softnessPx` on the
   * 512-px sticker (0..30). `edgeColor`: "Farbe" uses the mean colour next to the gap ("Rand").
   * `corners`: bit mask clockwise from top left. `sides`: fill empty strips along the sides too.
   */
  data class Options(
    val mode: String = "off",
    val softnessPx: Float = 12f,
    val color: Int = Color.WHITE,
    val edgeColor: Boolean = false,
    val corners: Int = 15,
    val sides: Boolean = false
  )

  fun draw(canvas: Canvas, source: Bitmap, src: Rect, dst: RectF, paint: Paint, options: Options) {
    if (options.mode == "off" || (options.corners == 0 && !options.sides)) {
      canvas.drawBitmap(source, src, dst, paint)
      return
    }
    val w = dst.width().roundToInt().coerceAtLeast(1)
    val h = dst.height().roundToInt().coerceAtLeast(1)
    val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    try {
      Canvas(bitmap).drawBitmap(source, src, Rect(0, 0, w, h), Paint(Paint.FILTER_BITMAP_FLAG))
      val pixels = IntArray(w * h)
      bitmap.getPixels(pixels, 0, w, 0, 0, w, h)
      bitmap.setPixels(apply(pixels, w, h, options), 0, w, 0, 0, w, h)
      canvas.drawBitmap(bitmap, null, dst, paint)
    } finally {
      bitmap.recycle()
    }
  }

  /** The fill on raw ARGB pixels of the cropped picture (w × h, about sticker size). */
  internal fun apply(pixels: IntArray, w: Int, h: Int, options: Options): IntArray {
    val gap = CornerGaps.mask(pixels, w, h, options.corners, options.sides)
    val color = if (options.edgeColor) CornerGaps.edgeColor(pixels, w, h, gap) else options.color
    val scale = maxOf(w, h) / STICKER_PX
    return CornerBlend.fill(pixels, w, h, gap, options.mode, options.softnessPx, color, scale)
  }

  internal fun average(colors: List<Int>): Int = Color.argb(
    colors.map(Color::alpha).average().roundToInt(),
    colors.map(Color::red).average().roundToInt(),
    colors.map(Color::green).average().roundToInt(),
    colors.map(Color::blue).average().roundToInt()
  )

  private const val STICKER_PX = 512f
}
