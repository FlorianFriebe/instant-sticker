/** The outline around a cut-out in the editor, computed exactly like in the finished sticker ([OutlineField]). */
package com.frieb.wasticker.motion

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffColorFilter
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
  private data class Job(val uri: String, val radius: Float)

  private class Ring(val bitmap: Bitmap, val pad: Float)

  private val density = resources.displayMetrics.density
  private val area = RectF()
  private var uri: String? = null
  private var radiusDp = 0f

  @Volatile
  private var wanted: Job? = null
  private var ring: Ring? = null
  private var clip = true
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)

  fun setUri(value: String?) {
    uri = value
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
    val before = wanted
    if (before != null && before.uri == source && abs(before.radius - share) < SAME_RADIUS) return
    val job = Job(source, share)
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
    val saved = canvas.save()
    if (clip) canvas.clipRect(area)
    val pad = now.pad * max(area.width(), area.height())
    canvas.drawBitmap(
      now.bitmap,
      null,
      RectF(area.left - pad, area.top - pad, area.right + pad, area.bottom + pad),
      paint
    )
    canvas.restoreToCount(saved)
  }

  private companion object {
    val main = Handler(Looper.getMainLooper())
    const val SIDE = 640
    const val SAME_RADIUS = 0.0004f
    val worker = Executors.newSingleThreadExecutor { Thread(it, "cutout-outline").apply { isDaemon = true } }

    fun build(job: Job): Ring? {
      val path = Uri.parse(job.uri).path ?: return null
      val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      BitmapFactory.decodeFile(path, bounds)
      val options = BitmapFactory.Options()
      options.inSampleSize = 1
      while (max(bounds.outWidth, bounds.outHeight) / (options.inSampleSize * 2) >= SIDE) options.inSampleSize *= 2
      val cut = BitmapFactory.decodeFile(path, options) ?: return null
      return ringOf(cut, job.radius).also { cut.recycle() }
    }

    /** White ring of [share] (of the longer side) around the subject in [cut], with room on every side. */
    fun ringOf(cut: Bitmap, share: Float): Ring {
      val k = SIDE.toFloat() / max(cut.width, cut.height)
      val w = (cut.width * k).toInt().coerceAtLeast(1)
      val h = (cut.height * k).toInt().coerceAtLeast(1)
      val radius = share * SIDE
      val pad = ceil(radius).toInt() + 2
      val fw = w + 2 * pad
      val fh = h + 2 * pad
      val field = Bitmap.createBitmap(fw, fh, Bitmap.Config.ARGB_8888)
      Canvas(field).drawBitmap(cut, null, Rect(pad, pad, pad + w, pad + h), Paint(Paint.FILTER_BITMAP_FLAG))
      val px = IntArray(fw * fh)
      field.getPixels(px, 0, fw, 0, 0, fw, fh)
      val alpha = OutlineField.alphaBytes(OutlineField.coverage(px, fw, fh, radius), 255)
      for (i in px.indices) px[i] = (alpha[i] shl 24) or (Color.WHITE and 0xFFFFFF)
      field.setPixels(px, 0, fw, 0, 0, fw, fh)
      return Ring(field, pad.toFloat() / SIDE)
    }
  }
}
