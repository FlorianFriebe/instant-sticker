/**
 * Native drawing over the photo in "Freistellen": the glow around found subjects, pen strokes that
 * cut live under the finger, and the "Punkte" animation when the background goes.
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

/** One stroke, points normalized to the picture; [ring] = "Umkreisen" (the inside counts). */
class StageStroke(val erase: Boolean, val radius: Float, val points: FloatArray, val ring: Boolean)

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
  private var accent = Color.WHITE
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

  fun setColors(accentColor: Int, scrimColor: Int) {
    accent = accentColor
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
    if (points.size == 2) rLineTo(0.1f, 0f)
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    if (area.isEmpty) return
    val now = SystemClock.uptimeMillis()
    val passed = if (drawnAt == 0L) 0L else (now - drawnAt).coerceAtMost(MAX_FRAME_MS)
    drawnAt = now
    val fading = stepGlow(passed)
    val saved = canvas.save()
    canvas.clipRect(area)
    strokes.forEach { drawStroke(canvas, it) }
    val dotting = drawDots(canvas, now)
    if (glowLevel > 0f) drawGlow(canvas, now)
    canvas.restoreToCount(saved)
    if (fading || dotting || (glowOn && !still)) postInvalidateOnAnimation() else drawnAt = 0L
  }

  /** Moves the glow towards on or off; true while it still changes. */
  private fun stepGlow(passedMs: Long): Boolean {
    val target = if (glowOn) 1f else 0f
    if (still) glowLevel = target
    val step = max(passedMs, 1L) / GLOW_FADE_MS
    glowLevel = if (glowLevel < target) minOf(target, glowLevel + step) else max(target, glowLevel - step)
    return glowLevel != target
  }

  private fun drawStroke(canvas: Canvas, stroke: StageStroke) {
    val line = path(stroke.points)
    if (stroke.ring) {
      line.close()
      val color = if (stroke.erase) Color.WHITE else accent
      linePaint.pathEffect = null
      linePaint.style = Paint.Style.FILL
      linePaint.color = withAlpha(color, RING_FILL)
      canvas.drawPath(line, linePaint)
      linePaint.style = Paint.Style.STROKE
      linePaint.strokeWidth = RING_LINE * density
      linePaint.pathEffect = DashPathEffect(floatArrayOf(RING_DASH * density, RING_GAP * density), 0f)
      linePaint.color = color
      canvas.drawPath(line, linePaint)
      linePaint.pathEffect = null
      return
    }
    val photo = shader
    val paint = linePaint
    paint.style = Paint.Style.STROKE
    paint.strokeWidth = max(1f, stroke.radius * 2f * max(area.width(), area.height()))
    if (photo != null) {
      // The photo itself comes back; when erasing, dimmed like the rest of the background.
      paint.color = Color.BLACK
      paint.shader = photo
      canvas.drawPath(line, paint)
      paint.shader = null
      if (!stroke.erase) return
      paint.color = scrim
    } else {
      paint.color = if (stroke.erase) scrim else withAlpha(accent, NO_PHOTO)
    }
    canvas.drawPath(line, paint)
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
    const val RING_FILL = 0.3f
    const val RING_LINE = 3f
    const val RING_DASH = 8f
    const val RING_GAP = 6f
    const val NO_PHOTO = 0.5f
  }
}
