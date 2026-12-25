/** Last step of every cut-out: a smooth edge without the old background's colour. */
package com.frieb.wasticker.media

import kotlin.math.max
import kotlin.math.min

object CutoutEdge {
  /**
   * Finishes [argb] ([w]×[h], alpha = the mask, colours = the photo) in place: [EdgeSmooth] with
   * "Glätte" [smooth] 0..100, then [EdgeColors]. Only the box around the subject is worked on.
   */
  fun finish(argb: IntArray, w: Int, h: Int, smooth: Int) {
    val b = CutoutGeometry.alphaBounds(argb, w, h, threshold = 0) ?: return
    val radius = EdgeSmooth.radiusFor(smooth, w, h)
    // Some room, so the blur and the background estimate see what lies next to the subject.
    val pad = max(radius * 3, max(w, h) / 20)
    val left = max(0, (b.x * w).toInt() - pad)
    val top = max(0, (b.y * h).toInt() - pad)
    val right = min(w, ((b.x + b.width) * w).toInt() + pad + 1)
    val bottom = min(h, ((b.y + b.height) * h).toInt() + pad + 1)
    val bw = right - left
    val bh = bottom - top
    val part = IntArray(bw * bh)
    for (y in 0 until bh) System.arraycopy(argb, (top + y) * w + left, part, y * bw, bw)
    EdgeSmooth.apply(part, bw, bh, radius)
    EdgeColors.apply(part, bw, bh)
    for (y in 0 until bh) System.arraycopy(part, y * bw, argb, (top + y) * w + left, bw)
  }
}
