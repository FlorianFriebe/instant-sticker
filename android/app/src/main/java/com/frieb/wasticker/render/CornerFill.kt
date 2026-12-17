/** Repairs the small background wedges left by rounded source pictures inside a square crop. */
package com.frieb.wasticker.render

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.min
import kotlin.math.roundToInt

object CornerFill {
  data class Options(
    val mode: String = "off",
    val transitionPx: Float = 3f,
    val color: Int = Color.WHITE,
    val corners: Int = 15
  )

  fun draw(canvas: Canvas, source: Bitmap, src: Rect, dst: RectF, paint: Paint, options: Options) {
    if (options.mode == "off" || options.corners == 0) {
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
      for (corner in 0..3) {
        if ((options.corners and (1 shl corner)) != 0) repair(pixels, w, h, corner, options)
      }
      bitmap.setPixels(pixels, 0, w, 0, 0, w, h)
      canvas.drawBitmap(bitmap, null, dst, paint)
    } finally {
      bitmap.recycle()
    }
  }

  private fun distance(a: Int, b: Int): Int = maxOf(
    abs(Color.alpha(a) - Color.alpha(b)),
    abs(Color.red(a) - Color.red(b)),
    abs(Color.green(a) - Color.green(b)),
    abs(Color.blue(a) - Color.blue(b))
  )

  private fun mix(a: Int, b: Int, t: Float): Int {
    fun channel(x: Int, y: Int) = (x + (y - x) * t).roundToInt().coerceIn(0, 255)
    return Color.argb(
      channel(Color.alpha(a), Color.alpha(b)),
      channel(Color.red(a), Color.red(b)),
      channel(Color.green(a), Color.green(b)),
      channel(Color.blue(a), Color.blue(b))
    )
  }

  internal fun average(colors: List<Int>): Int = Color.argb(
    colors.map(Color::alpha).average().roundToInt(),
    colors.map(Color::red).average().roundToInt(),
    colors.map(Color::green).average().roundToInt(),
    colors.map(Color::blue).average().roundToInt()
  )

  private fun repair(pixels: IntArray, w: Int, h: Int, corner: Int, options: Options) {
    val limit = min(w, h) / 4
    if (limit < 4) return
    fun index(x: Int, y: Int): Int {
      val px = if (corner == 1 || corner == 2) w - 1 - x else x
      val py = if (corner >= 2) h - 1 - y else y
      return py * w + px
    }
    fun at(x: Int, y: Int) = pixels[index(x.coerceIn(0, w - 1), y.coerceIn(0, h - 1))]
    val background = at(0, 0)
    fun edge(horizontal: Boolean): Int? = (2 until limit).firstOrNull { d ->
      (0..2).all { offset -> distance(background, if (horizontal) at(d + offset, 0) else at(0, d + offset)) > 32 }
    }
    val rx = edge(true) ?: return
    val ry = edge(false) ?: return
    if (abs(rx - ry) > maxOf(4, min(rx, ry) / 3)) return
    val r = (rx + ry) / 2f
    val diagonal = (r * (1f - 0.7071068f)).roundToInt().coerceAtLeast(1)
    if (distance(
        background,
        at(
          diagonal + maxOf(4, (r * 0.12f).roundToInt()),
          diagonal + maxOf(4, (r * 0.12f).roundToInt())
        )
      ) <=
      32
    ) {
      return
    }
    val sampleInset = maxOf(6, (r * 0.12f).roundToInt())
    val edgeColor = average(
      (0 until sampleInset).flatMap { offset ->
        listOf(at(rx + sampleInset + offset, 0), at(0, ry + sampleInset + offset))
      }
    )
    val bound = r.roundToInt().coerceAtMost(limit)
    for (y in 0 until bound) {
      for (x in 0 until bound) {
        val d = hypot(r - x, r - y)
        if (d <= r || distance(background, at(x, y)) > 48) continue
        val bx = (r + (x - r) * r / d).roundToInt()
        val by = (r + (y - r) * r / d).roundToInt()
        val reflectionX = (2 * bx - x + 1).coerceIn(0, w - 1)
        val reflectionY = (2 * by - y + 1).coerceIn(0, h - 1)
        val nearby = at(reflectionX, reflectionY)
        val boundary = at(bx + 2, by + 2)
        val seam = if (distance(background, boundary) > 48) boundary else nearby
        val fill = when (options.mode) {
          "color" -> options.color
          "extend" -> nearby
          else -> edgeColor
        }
        val t = if (options.transitionPx <= 0f) 1f else ((d - r) / options.transitionPx).coerceIn(0f, 1f)
        pixels[index(x, y)] = mix(seam, fill, t)
      }
    }
  }
}
