/**
 * The outline around a cut-out in the editor, computed exactly like in the finished sticker ([OutlineField]).
 * Pen strokes that the cut-out picture does not have yet count too, so the outline follows the finger.
 */
package com.frieb.wasticker.motion

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffColorFilter
import android.graphics.PorterDuffXfermode
import android.graphics.Rect
import android.graphics.RectF
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.view.View
import com.frieb.wasticker.render.OutlineField
import java.util.concurrent.Executors
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.max

class CutoutOutlineView(context: Context) : View(context) {
  /** What the ring was computed from; the same values again need no new one. */
  private class Job(val uri: String, val radius: Float, val strokes: List<StageStroke>) {
    fun same(other: Job): Boolean =
      uri == other.uri &&
        abs(radius - other.radius) < SAME_RADIUS &&
        strokes.size == other.strokes.size &&
        strokes.indices.all { strokes[it].sameShape(other.strokes[it]) }
  }

  /** [inside]: only the part that lies in erased strokes, for the view above them; null without one. */
  internal class Ring(val bitmap: Bitmap, val inside: Bitmap?, val pad: Float)

  private val density = resources.displayMetrics.density
  private val area = RectF()
  private var uri: String? = null
  private var radiusDp = 0f

  @Volatile
  private var wanted: Job? = null
  private var ring: Ring? = null
  private var clip = true
  private var strokes: List<StageStroke> = emptyList()

  /** This view lies above the pen strokes and shows only the new edge inside what is being erased. */
  var above = false
    set(value) {
      field = value
      invalidate()
    }
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)

  fun setUri(value: String?) {
    uri = value
    request()
  }

  /** Strokes not yet in the picture. "Nur Motiv" is left out: its result is not known here. */
  fun setStrokes(value: List<StageStroke>) {
    strokes = value.filterNot { it.guess }
    request()
  }

  /** The picture's box in dp and the outline's thickness in dp. */
  fun setArea(left: Float, top: Float, width: Float, height: Float, radius: Float) {
    area.set(left * density, top * density, (left + width) * density, (top + height) * density)
    radiusDp = radius
    request()
    invalidate()
  }

  fun setLook(color: Int, clipAtEdge: Boolean) {
    paint.colorFilter = PorterDuffColorFilter(color, PorterDuff.Mode.SRC_IN)
    clip = clipAtEdge
    invalidate()
  }

  private fun request() {
    val source = uri ?: return
    if (area.isEmpty || radiusDp <= 0f) return
    // The radius as a share of the picture: it stays the same while the view is zoomed.
    val share = radiusDp * density / max(area.width(), area.height())
    val job = Job(source, share, strokes)
    if (wanted?.same(job) == true) return
    wanted = job
    worker.execute {
      // A newer request (ruler still moving, next stroke) makes this one pointless.
      if (wanted !== job) return@execute
      val next = try {
        build(job)
      } catch (_: Throwable) {
        null
      }
      main.post {
        if (next != null && (wanted === job || wanted?.uri == job.uri)) {
          ring = next
          invalidate()
        }
      }
    }
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    val now = ring ?: return
    val shown = (if (above) now.inside else now.bitmap) ?: return
    val saved = canvas.save()
    if (clip) canvas.clipRect(area)
    val pad = now.pad * max(area.width(), area.height())
    canvas.drawBitmap(
      shown,
      null,
      RectF(area.left - pad, area.top - pad, area.right + pad, area.bottom + pad),
      paint
    )
    canvas.restoreToCount(saved)
  }

  internal companion object {
    private val main = Handler(Looper.getMainLooper())
    private const val SIDE = 640
    private const val SAME_RADIUS = 0.0004f
    private val CLEAR = PorterDuffXfermode(PorterDuff.Mode.CLEAR)
    private val worker = Executors.newSingleThreadExecutor { Thread(it, "cutout-outline").apply { isDaemon = true } }

    /** Only touched on [worker]: the small picture for the next stroke point, and the last ring for the second view. */
    private var kept: Pair<String, Bitmap>? = null
    private var last: Pair<Job, Ring>? = null

    private fun build(job: Job): Ring? {
      last?.let { (made, ring) -> if (made.same(job)) return ring }
      val cut = small(job.uri) ?: return null
      return ringOf(cut, job.radius, job.strokes).also { last = job to it }
    }

    /** The cut-out with [SIDE] pixels on its longer side. */
    private fun small(uri: String): Bitmap? {
      kept?.let { (from, bitmap) -> if (from == uri) return bitmap }
      val path = Uri.parse(uri).path ?: return null
      val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      BitmapFactory.decodeFile(path, bounds)
      val options = BitmapFactory.Options()
      options.inSampleSize = 1
      while (max(bounds.outWidth, bounds.outHeight) / (options.inSampleSize * 2) >= SIDE) options.inSampleSize *= 2
      val cut = BitmapFactory.decodeFile(path, options) ?: return null
      val k = SIDE.toFloat() / max(cut.width, cut.height)
      val w = (cut.width * k).toInt().coerceAtLeast(1)
      val h = (cut.height * k).toInt().coerceAtLeast(1)
      val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
      Canvas(bitmap).drawBitmap(cut, null, Rect(0, 0, w, h), Paint(Paint.FILTER_BITMAP_FLAG))
      cut.recycle()
      kept = uri to bitmap
      return bitmap
    }

    /** White ring of [share] (of the longer side) around the subject in [cut] after [strokes], with room on every side. */
    fun ringOf(cut: Bitmap, share: Float, strokes: List<StageStroke>): Ring {
      val side = max(cut.width, cut.height)
      val radius = share * side
      val pad = ceil(radius).toInt() + 2
      val w = cut.width + 2 * pad
      val h = cut.height + 2 * pad
      val box = RectF(pad.toFloat(), pad.toFloat(), (pad + cut.width).toFloat(), (pad + cut.height).toFloat())
      val field = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
      val canvas = Canvas(field)
      canvas.drawBitmap(cut, pad.toFloat(), pad.toFloat(), null)
      canvas.clipRect(box)
      val pen = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }
      strokes.forEach {
        pen.xfermode = if (it.erase) CLEAR else null
        it.fill(canvas, box, pen)
      }
      val px = IntArray(w * h)
      field.getPixels(px, 0, w, 0, 0, w, h)
      val alpha = OutlineField.alphaBytes(OutlineField.coverage(px, w, h, radius), 255)
      val inside = if (strokes.any { it.erase }) erased(strokes, box, w, h, px, alpha) else null
      for (i in px.indices) px[i] = (alpha[i] shl 24) or (Color.WHITE and 0xFFFFFF)
      field.setPixels(px, 0, w, 0, 0, w, h)
      return Ring(field, inside, pad.toFloat() / side)
    }

    /** The ring ([ring], alpha) inside the erased strokes and beside what is left of the subject ([mask]). */
    private fun erased(strokes: List<StageStroke>, box: RectF, w: Int, h: Int, mask: IntArray, ring: IntArray): Bitmap {
      val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
      val canvas = Canvas(bitmap)
      val pen = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }
      strokes.forEach { if (it.erase) it.fill(canvas, box, pen) }
      val px = IntArray(w * h)
      bitmap.getPixels(px, 0, w, 0, 0, w, h)
      for (i in px.indices) {
        val a = (px[i] ushr 24) * ring[i] / 255 * (255 - (mask[i] ushr 24)) / 255
        px[i] = (a shl 24) or (Color.WHITE and 0xFFFFFF)
      }
      bitmap.setPixels(px, 0, w, 0, 0, w, h)
      return bitmap
    }
  }
}
