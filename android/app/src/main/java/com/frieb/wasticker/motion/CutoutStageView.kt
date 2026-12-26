/**
 * Native drawing over the photo in "Freistellen": the glow around found subjects, pen strokes that
 * cut live under the finger with a light colour on top, and the "Punkte" animation when the background goes.
 */
package com.frieb.wasticker.motion

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.DashPathEffect
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import android.graphics.Shader
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.View
import com.frieb.wasticker.media.MediaFrames
import java.lang.ref.SoftReference
import java.util.concurrent.Executors
import kotlin.math.PI
import kotlin.math.max
import kotlin.math.sin

class CutoutStageView(context: Context) : View(context) {
  private val density = resources.displayMetrics.density
  private val area = RectF()
  private var pictureUri: String? = null
  private var picture: Bitmap? = null
  private var shader: BitmapShader? = null

  private var glow: List<Path> = emptyList()
  private var glowPoints: List<FloatArray> = emptyList()
  private var glowOn = false
  private var glowLevel = 0f
  private var strokes: List<StageStroke> = emptyList()

  /** Stroke that shows its colour; it stays for the fade after the finger lifts. */
  private var tint: StageStroke? = null
  private var tintHeld = false
  private var tintLevel = 0f
  private var accent = Color.WHITE
  private var removal = Color.WHITE
  private var scrim = Color.TRANSPARENT

  private var run = 0
  private var runStart = 0L
  private var centerX = 0.5f
  private var centerY = 0.5f
  private var drawnAt = 0L

  /** "Animationen entfernen": no running light, no dots. */
  var still = false
    set(value) {
      field = value
      invalidate()
    }

  private val photoPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
  private val linePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    strokeJoin = Paint.Join.ROUND
    strokeCap = Paint.Cap.ROUND
  }

  /** The picture's box in dp: left, top, width, height. */
  fun setArea(left: Float, top: Float, width: Float, height: Float) {
    area.set(left * density, top * density, (left + width) * density, (top + height) * density)
    placeShader()
    buildGlow()
    invalidate()
  }

  /** [accentColor] marks what stays, [removalColor] what goes. */
  fun setColors(accentColor: Int, scrimColor: Int, removalColor: Int) {
    accent = accentColor
    removal = removalColor
    scrim = scrimColor
    invalidate()
  }

  fun setPicture(uri: String?) {
    if (uri == pictureUri) return
    pictureUri = uri
    picture = null
    shader = null
    if (uri == null) return
    if (keptUri == uri) kept?.get()?.let { return usePicture(it) }
    val app = context.applicationContext
    loader.execute {
      val bmp = try {
        MediaFrames.decodeOrientedBitmap(app, Uri.parse(uri), PICTURE_SIDE)
      } catch (_: Throwable) {
        null
      }
      main.post {
        if (bmp != null) {
          keptUri = uri
          kept = SoftReference(bmp)
          if (pictureUri == uri) usePicture(bmp)
        }
      }
    }
  }

  internal fun usePicture(bmp: Bitmap) {
    picture = bmp
    shader = BitmapShader(bmp, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP)
    placeShader()
    invalidate()
  }

  fun setGlow(contours: List<FloatArray>) {
    glowOn = contours.isNotEmpty()
    // The last lines stay for the fade-out.
    if (glowOn) {
      glowPoints = contours
      buildGlow()
    }
    invalidate()
  }

  fun setStrokes(next: List<StageStroke>) {
    strokes = next
    val held = next.lastOrNull { it.live }
    tintHeld = held != null
    if (held != null) {
      tint = held
      tintLevel = 1f
    }
    invalidate()
  }

  /** A new [id] starts "Punkte" from the subject's centre ([x], [y] normalized). */
  fun startDots(id: Int, x: Float, y: Float) {
    if (id == run) return
    run = id
    centerX = x
    centerY = y
    runStart = if (id > 0 && !still) SystemClock.uptimeMillis() else 0L
    invalidate()
  }

  private fun placeShader() {
    val bmp = picture ?: return
    if (area.isEmpty) return
    val place = Matrix().apply {
      setScale(area.width() / bmp.width, area.height() / bmp.height)
      postTranslate(area.left, area.top)
    }
    shader?.setLocalMatrix(place)
  }

  private fun buildGlow() {
    glow = glowPoints.map { path(it).apply { close() } }
  }

  private fun path(points: FloatArray): Path = Path().apply {
    var i = 0
    while (i + 1 < points.size) {
      val x = area.left + points[i] * area.width()
      val y = area.top + points[i + 1] * area.height()
      if (i == 0) moveTo(x, y) else lineTo(x, y)
      i += 2
    }
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    if (area.isEmpty) return
    val now = SystemClock.uptimeMillis()
    val passed = if (drawnAt == 0L) 0L else (now - drawnAt).coerceAtMost(MAX_FRAME_MS)
    drawnAt = now
    val fading = stepGlow(passed)
    val paling = stepTint(passed)
    val saved = canvas.save()
    canvas.clipRect(area)
    strokes.forEach { if (!it.guess) drawStroke(canvas, it) }
    // What "Nur Motiv" changes shows only in the next picture: its ring stays coloured until then.
    strokes.forEach { if (it.guess && !it.live) drawTint(canvas, it, 1f) }
    tint?.let { drawTint(canvas, it, tintLevel) }
    val dotting = drawDots(canvas, now)
    if (glowLevel > 0f) drawGlow(canvas, now)
    canvas.restoreToCount(saved)
    if (fading || paling || dotting || (glowOn && !still)) postInvalidateOnAnimation() else drawnAt = 0L
  }

  /** Moves the glow towards on or off; true while it still changes. */
  private fun stepGlow(passedMs: Long): Boolean {
    val target = if (glowOn) 1f else 0f
    if (still) glowLevel = target
    val step = max(passedMs, 1L) / GLOW_FADE_MS
    glowLevel = if (glowLevel < target) minOf(target, glowLevel + step) else max(target, glowLevel - step)
    return glowLevel != target
  }

  /** Lets the colour of a finished stroke go; true while it still changes. */
  private fun stepTint(passedMs: Long): Boolean {
    if (tint == null || tintHeld) return false
    tintLevel = if (still) 0f else tintLevel - max(passedMs, 1L) / TINT_FADE_MS
    if (tintLevel > 0f) return true
    tint = null
    return false
  }

  /** A light colour with a clear edge over the painted area, so it also shows where nothing changes. */
  private fun drawTint(canvas: Canvas, stroke: StageStroke, level: Float) {
    val edge = TINT_EDGE * density
    val layer = canvas.saveLayerAlpha(area, (level.coerceIn(0f, 1f) * 255f).toInt())
    val paint = linePaint
    paint.color = if (stroke.erase) removal else accent
    if (stroke.ring) {
      paint.color = withAlpha(paint.color, TINT_FILL)
      stroke.fill(canvas, area, paint)
      paint.color = if (stroke.erase) removal else accent
      paint.style = Paint.Style.STROKE
      paint.strokeWidth = edge
      canvas.drawPath(stroke.path(area), paint)
    } else {
      stroke.fill(canvas, area, paint)
      paint.strokeWidth = max(1f, stroke.width(area) - 2f * edge)
      paint.xfermode = CLEAR
      canvas.drawPath(stroke.path(area), paint)
      paint.xfermode = null
      paint.color = withAlpha(paint.color, TINT_FILL)
      canvas.drawPath(stroke.path(area), paint)
    }
    canvas.restoreToCount(layer)
  }

  private fun drawStroke(canvas: Canvas, stroke: StageStroke) {
    val paint = linePaint
    val photo = shader
    if (photo != null) {
      // The photo itself comes back; when erasing, dimmed like the rest of the background.
      paint.color = Color.BLACK
      paint.shader = photo
      stroke.fill(canvas, area, paint)
      paint.shader = null
    }
    if (!stroke.erase) return
    paint.color = scrim
    stroke.fill(canvas, area, paint)
  }

  /** The untouched photo as shrinking dots over the finished cut-out; true while it runs. */
  private fun drawDots(canvas: Canvas, now: Long): Boolean {
    if (runStart == 0L) return false
    val t = (now - runStart) / CutoutDots.DURATION_MS.toFloat()
    val photo = shader
    if (t >= 1f || still || photo == null) {
      runStart = 0L
      return false
    }
    photoPaint.shader = photo
    if (CutoutDots.covers(t)) {
      canvas.drawRect(area, photoPaint)
    } else {
      val w = area.width()
      val h = area.height()
      CutoutDots.forEach(t, w, h, centerX * w, centerY * h) { x, y, r ->
        canvas.drawCircle(area.left + x, area.top + y, r, photoPaint)
      }
    }
    return true
  }

  private fun drawGlow(canvas: Canvas, now: Long) {
    val seconds = if (still) 0f else now % GLOW_LOOP_MS / 1000f
    val unit = max(area.width(), area.height())
    val breath = GLOW_FILL + GLOW_BREATH * sin(seconds * 2f * PI.toFloat() / GLOW_BREATH_S)
    glow.forEachIndexed { i, line ->
      linePaint.pathEffect = null
      linePaint.style = Paint.Style.FILL
      linePaint.color = withAlpha(accent, breath * glowLevel)
      canvas.drawPath(line, linePaint)
      linePaint.style = Paint.Style.STROKE
      linePaint.strokeWidth = GLOW_LINE * density
      linePaint.color = withAlpha(Color.WHITE, GLOW_WHITE * glowLevel)
      canvas.drawPath(line, linePaint)
      val dash = unit * GLOW_LIGHT
      val gap = unit * GLOW_DARK
      linePaint.pathEffect = DashPathEffect(
        floatArrayOf(dash, gap),
        -(seconds * GLOW_ROUNDS_PER_S + i * 0.3f) * (dash + gap)
      )
      linePaint.strokeWidth = GLOW_LIGHT_LINE * density
      linePaint.color = withAlpha(accent, glowLevel)
      canvas.drawPath(line, linePaint)
      linePaint.pathEffect = null
    }
  }

  private fun withAlpha(color: Int, share: Float): Int =
    (color and 0xFFFFFF) or ((share.coerceIn(0f, 1f) * 255f).toInt() shl 24)

  private companion object {
    val main = Handler(Looper.getMainLooper())

    /** The last photo, shared by the canvas and the loupe; only touched on the main thread. */
    var keptUri: String? = null
    var kept: SoftReference<Bitmap>? = null
    val loader = Executors.newSingleThreadExecutor { Thread(it, "cutout-stage").apply { isDaemon = true } }
    const val PICTURE_SIDE = 1440
    const val MAX_FRAME_MS = 50L
    const val GLOW_FADE_MS = 200f
    const val GLOW_LINE = 2.5f
    const val GLOW_LIGHT_LINE = 3.5f
    const val GLOW_WHITE = 0.8f
    const val GLOW_FILL = 0.1f
    const val GLOW_BREATH = 0.05f
    const val GLOW_BREATH_S = 2.5f
    const val GLOW_LIGHT = 0.26f
    const val GLOW_DARK = 0.7f
    const val GLOW_ROUNDS_PER_S = 0.6f

    /** The loop is a whole number of breaths (2.5 s) and rounds (0.6 a second). */
    const val GLOW_LOOP_MS = 5_000L

    /** Same time as `quickGlide()`. */
    const val TINT_FADE_MS = 260f
    const val TINT_FILL = 0.42f
    const val TINT_EDGE = 2f
    val CLEAR = PorterDuffXfermode(PorterDuff.Mode.CLEAR)
  }
}
