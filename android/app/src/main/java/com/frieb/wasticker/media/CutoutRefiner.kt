/** Builds a cut-out from the chosen subjects and the pen strokes ("Freistellen" on photos). */
package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.Rect
import android.graphics.RectF
import android.net.Uri
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.atomic.AtomicInteger

object CutoutRefiner {
  /** A chosen subject: its PNG and where it lies on the photo (normalized). */
  class Layer(val file: File, val box: CutoutGeometry.SubjectBounds)

  class Request(
    val source: Uri,
    val layers: List<Layer>,
    val strokes: List<CutoutGeometry.BrushStroke>,
    /** "Glätte" 0..100. */
    val smooth: Int,
    /** Longer side of the result: small while painting, [CutoutSource.FULL_SIDE] for the sticker. */
    val maxSide: Int
  )

  private const val KEPT_FILES = 6
  private const val PREFIX = "refined_"
  private val counter = AtomicInteger()

  /**
   * The subjects first, then every stroke in order ("Behalten" brings the photo back, "Entfernen"
   * takes it away), then the edge ([CutoutEdge]). Always from scratch, so undo is just a shorter
   * list. Blocking.
   */
  fun refine(context: Context, request: Request): File = CutoutTurn.take { build(context, request) }

  private fun build(context: Context, request: Request): File {
    val full = request.maxSide >= CutoutSource.FULL_SIDE
    val source = if (full) {
      CutoutSource.read(context, request.source)
    } else {
      CutoutSource.readKept(context, request.source, request.maxSide)
    }
    val w = source.width
    val h = source.height
    val argb: IntArray
    val mask = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    try {
      val canvas = Canvas(mask)
      request.layers.forEach { drawLayer(canvas, it, w, h) }
      request.strokes.forEach { drawStroke(context, canvas, request.source, it, w, h) }
      argb = source.pixels(0, 0, w, h)
      withAlphaOf(argb, mask)
    } finally {
      mask.recycle()
      if (full) source.recycle()
    }
    CutoutEdge.finish(argb, w, h, request.smooth)
    val dir = cutoutDir(context)
    val out = File(dir, "$PREFIX${System.currentTimeMillis()}_${counter.incrementAndGet()}.png")
    writePng(argb, w, h, out)
    dropOld(dir)
    return out
  }

  /** Only results several steps old go: the screen may still show the last ones. */
  private fun dropOld(dir: File) {
    dir.listFiles { f -> f.name.startsWith(PREFIX) }
      ?.sortedByDescending { it.lastModified() }
      ?.drop(KEPT_FILES)
      ?.forEach { it.delete() }
  }

  private fun drawLayer(canvas: Canvas, layer: Layer, w: Int, h: Int) {
    val bmp = BitmapFactory.decodeFile(layer.file.absolutePath)
      ?: throw SubjectCutout.CutoutException("CUTOUT_READ", "Freistellung nicht gefunden. Bitte neu starten.")
    val b = layer.box
    val dst = RectF(b.x * w, b.y * h, (b.x + b.width) * w, (b.y + b.height) * h)
    canvas.drawBitmap(bmp, null, dst, Paint(Paint.FILTER_BITMAP_FLAG))
    bmp.recycle()
  }

  private fun drawStroke(
    context: Context,
    canvas: Canvas,
    uri: Uri,
    stroke: CutoutGeometry.BrushStroke,
    w: Int,
    h: Int
  ) {
    val px = CutoutGeometry.strokePixels(stroke.points, w, h)
    if (px.size < 2) return
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.WHITE
      if (stroke.erase) xfermode = PorterDuffXfermode(PorterDuff.Mode.CLEAR)
    }
    if (stroke.mode == CutoutGeometry.MODE_LINE) {
      paint.style = Paint.Style.STROKE
      paint.strokeCap = Paint.Cap.ROUND
      paint.strokeJoin = Paint.Join.ROUND
      paint.strokeWidth = CutoutGeometry.strokeWidthPx(stroke.radius, w, h)
      canvas.drawPath(strokePath(px), paint)
      return
    }
    val ring = strokePath(px).apply { close() }
    val subject = if (stroke.mode == CutoutGeometry.MODE_SUBJECT) ringSubject(context, uri, stroke) else null
    if (subject == null) {
      canvas.drawPath(ring, paint)
      return
    }
    drawRingSubject(canvas, ring, subject, stroke, w, h)
  }

  /** The found subject, but only where it lies inside the ring. */
  private fun drawRingSubject(
    canvas: Canvas,
    ring: Path,
    subject: Bitmap,
    stroke: CutoutGeometry.BrushStroke,
    w: Int,
    h: Int
  ) {
    val box = CutoutGeometry.ringBounds(stroke.points)
    val dst = RectF(box.x * w, box.y * h, (box.x + box.width) * w, (box.y + box.height) * h)
    val into = Paint().apply {
      if (stroke.erase) xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_OUT)
    }
    val layer = canvas.saveLayer(null, into)
    canvas.drawPath(ring, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE })
    val inside = Paint(Paint.FILTER_BITMAP_FLAG).apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC_IN) }
    canvas.drawBitmap(subject, null, dst, inside)
    canvas.restoreToCount(layer)
    subject.recycle()
  }

  internal fun strokePath(px: FloatArray): Path = Path().apply {
    moveTo(px[0], px[1])
    // A single tap still leaves a round dot.
    if (px.size == 2) lineTo(px[0] + 0.1f, px[1])
    var i = 2
    while (i + 1 < px.size) {
      lineTo(px[i], px[i + 1])
      i += 2
    }
  }

  /**
   * The subject inside the ring, searched once in the full photo and kept as a PNG, because every
   * step replays all strokes; null when there is none (then the whole ring counts).
   */
  private fun ringSubject(context: Context, uri: Uri, stroke: CutoutGeometry.BrushStroke): Bitmap? {
    if (stroke.points.size < 6) return null
    val dir = cutoutDir(context)
    val file = File(dir, "ring_${hash("$uri:" + stroke.points.joinToString(","))}.png")
    // An empty file: searched before, nothing there.
    if (file.exists()) return if (file.length() == 0L) null else BitmapFactory.decodeFile(file.absolutePath)
    val source = CutoutSource.read(context, uri)
    val b = CutoutGeometry.ringBounds(stroke.points)
    val r = Rect(
      (b.x * source.width).toInt().coerceIn(0, source.width - 1),
      (b.y * source.height).toInt().coerceIn(0, source.height - 1),
      ((b.x + b.width) * source.width).toInt().coerceAtMost(source.width),
      ((b.y + b.height) * source.height).toInt().coerceAtMost(source.height)
    )
    if (r.width() < 2 || r.height() < 2) return null
    val part = Bitmap.createBitmap(source, r.left, r.top, r.width(), r.height())
    val found = try {
      SubjectCutout.foregroundOf(context, part)
    } catch (e: SubjectCutout.CutoutException) {
      // Not ready yet: use the whole ring now, search again next time.
      return null
    }
    val empty = found == null ||
      CutoutGeometry.alphaBounds(
        found.pixels(0, 0, found.width, found.height),
        found.width,
        found.height
      ) == null
    if (empty) {
      file.createNewFile()
      return null
    }
    FileOutputStream(file).use { found!!.compress(Bitmap.CompressFormat.PNG, 100, it) }
    return found
  }
}
