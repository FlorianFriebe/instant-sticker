/** The single subjects of a photo ("Motiv 1", "Motiv 2" …): sorts them and writes one small PNG for each. */
package com.frieb.wasticker.media

import android.graphics.Bitmap
import java.io.File
import kotlin.math.floor
import kotlin.math.min
import kotlin.math.roundToInt

/** One subject: its PNG covers only [box] (normalized), [contour] is its outer line (x,y pairs, 0..1). */
class FoundSubject(val file: File, val box: CutoutGeometry.SubjectBounds, val contour: FloatArray)

object SubjectParts {
  /** What ML Kit found: a mask bitmap placed at [left], [top] of the photo. */
  class Part(val left: Int, val top: Int, val mask: Bitmap)

  const val MAX_SUBJECTS = 5

  /** Subjects smaller than this share of the biggest one are not offered on their own. */
  const val MIN_SHARE = 0.03f

  /** Which of the [areas] (pixels per subject) are offered, biggest first; none when it is only one. */
  fun offered(areas: List<Int>): List<Int> {
    val biggest = areas.maxOrNull() ?: return emptyList()
    val kept = areas.indices.filter { areas[it] > 0 && areas[it] >= biggest * MIN_SHARE }
      .sortedByDescending { areas[it] }
      .take(MAX_SUBJECTS)
    return if (kept.size > 1) kept else emptyList()
  }

  /**
   * The separate shapes in [mask], for when the recognition only told what is subject at all. People who
   * touch each other stay together.
   */
  fun apart(mask: Bitmap): List<Part> {
    val w = mask.width
    val h = mask.height
    return MaskCleanup.apart(mask.pixels(0, 0, w, h), w, h, MAX_SUBJECTS, MIN_SHARE)
      .map { Part(0, 0, Bitmap.createBitmap(it, w, h, Bitmap.Config.ARGB_8888)) }
  }

  /**
   * [argb] is the cleaned cut-out of everything ([w]×[h]); with one subject it is that subject itself.
   * [scale]: size of the picture the [parts] were found in, compared to [w].
   */
  fun write(
    dir: File,
    key: String,
    argb: IntArray,
    w: Int,
    h: Int,
    parts: List<Part>,
    scale: Float = 1f
  ): List<FoundSubject> {
    val masks = parts.map { it.mask.pixels(0, 0, it.mask.width, it.mask.height) }
    val order = offered(masks.map { m -> m.count { (it ushr 24) >= 128 } })
    if (order.isEmpty()) return listOfNotNull(one(dir, "${key}_0", argb, w, h) { _, _, alpha -> alpha })
    return order.mapIndexedNotNull { n, i ->
      val part = parts[i]
      val mask = masks[i]
      val mw = part.mask.width
      one(dir, "${key}_$n", argb, w, h) { x, y, alpha ->
        val mx = (x + 0.5f) * scale - 0.5f - part.left
        val my = (y + 0.5f) * scale - 0.5f - part.top
        min(alpha, alphaBetween(mask, mw, part.mask.height, mx, my))
      }
    }
  }

  /** Alpha of [mask] at a spot between its pixels, so an enlarged edge has no steps; 0 outside. */
  internal fun alphaBetween(mask: IntArray, w: Int, h: Int, x: Float, y: Float): Int {
    if (x <= -1f || y <= -1f || x >= w || y >= h) return 0
    val x0 = floor(x).toInt()
    val y0 = floor(y).toInt()
    val fx = x - x0
    val fy = y - y0
    fun at(cx: Int, cy: Int) = if (cx in 0 until w && cy in 0 until h) mask[cy * w + cx] ushr 24 else 0
    val top = at(x0, y0) * (1f - fx) + at(x0 + 1, y0) * fx
    val low = at(x0, y0 + 1) * (1f - fx) + at(x0 + 1, y0 + 1) * fx
    return (top * (1f - fy) + low * fy).roundToInt()
  }

  private inline fun one(
    dir: File,
    name: String,
    argb: IntArray,
    w: Int,
    h: Int,
    alphaOf: (Int, Int, Int) -> Int
  ): FoundSubject? {
    val own = IntArray(w * h)
    for (y in 0 until h) {
      for (x in 0 until w) {
        val i = y * w + x
        val alpha = argb[i] ushr 24
        if (alpha != 0) own[i] = (alphaOf(x, y, alpha) shl 24) or (argb[i] and 0xFFFFFF)
      }
    }
    val box = CutoutGeometry.alphaBounds(own, w, h, threshold = 0) ?: return null
    val left = Math.round(box.x * w)
    val top = Math.round(box.y * h)
    val bw = Math.round(box.width * w)
    val bh = Math.round(box.height * h)
    val cut = IntArray(bw * bh)
    for (y in 0 until bh) System.arraycopy(own, (top + y) * w + left, cut, y * bw, bw)
    val file = File(dir, "subject_$name.png")
    writePng(cut, bw, bh, file)
    return FoundSubject(file, box, SubjectContour.trace(w, h) { x, y -> own[y * w + x] ushr 24 })
  }
}
