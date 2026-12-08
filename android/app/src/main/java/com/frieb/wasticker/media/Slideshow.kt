package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.net.Uri
import com.frieb.wasticker.render.WebpAnimMuxer
import com.frieb.wasticker.render.WebpStickerEngine
import java.io.File
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * "Als Animation": several photos become one animated WebP (a flip book), which the editor
 * then opens like a GIF (crop, text, tempo in "Trimmen"). Each photo is fitted whole into the
 * canvas of the first one; the rest of the canvas stays see-through.
 */
object Slideshow {
  const val MIN_PHOTOS = 2
  const val MAX_PHOTOS = 10

  /** How long each photo shows; "Trimmen → Tempo" changes it later. */
  const val FRAME_MS = 700

  /** Longer side of the flip book; the sticker is 512, a little more keeps crops sharp. */
  const val MAX_SIDE = 720

  /** Cache folder (CacheJanitor clears it after a day). */
  const val DIR = "slideshow"

  private const val QUALITY = 90

  /** Canvas size for a first photo of [w]×[h]: same shape, longer side [maxSide], even numbers. */
  fun canvasSize(
    w: Int,
    h: Int,
    maxSide: Int = MAX_SIDE,
  ): Pair<Int, Int> {
    val scale = maxSide.toFloat() / max(w, h).coerceAtLeast(1)
    fun even(v: Float) = (v.roundToInt() / 2 * 2).coerceAtLeast(2)
    return even(w * scale) to even(h * scale)
  }

  /** Where a [srcW]×[srcH] photo lands, whole and centred, in a [canvasW]×[canvasH] canvas. */
  fun fitRect(
    srcW: Int,
    srcH: Int,
    canvasW: Int,
    canvasH: Int,
  ): FloatArray {
    val scale = min(canvasW.toFloat() / srcW.coerceAtLeast(1), canvasH.toFloat() / srcH.coerceAtLeast(1))
    val w = srcW * scale
    val h = srcH * scale
    val left = (canvasW - w) / 2f
    val top = (canvasH - h) / 2f
    return floatArrayOf(left, top, left + w, top + h)
  }

  /** Builds the flip book from [uris] (in this order) and returns the file. */
  fun build(
    context: Context,
    uris: List<Uri>,
  ): File {
    require(uris.size in MIN_PHOTOS..MAX_PHOTOS) { "Wähle 2 bis 10 Fotos für eine Animation." }
    val frames = ArrayList<WebpAnimMuxer.FramePayload>(uris.size)
    var canvasW = 0
    var canvasH = 0
    val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    for (uri in uris) {
      val photo = MediaFrames.decodeOrientedBitmap(context, uri) ?: continue
      if (canvasW == 0) {
        val size = canvasSize(photo.width, photo.height)
        canvasW = size.first
        canvasH = size.second
      }
      val frame = Bitmap.createBitmap(canvasW, canvasH, Bitmap.Config.ARGB_8888)
      val r = fitRect(photo.width, photo.height, canvasW, canvasH)
      Canvas(frame).drawBitmap(photo, null, RectF(r[0], r[1], r[2], r[3]), paint)
      photo.recycle()
      frames.add(WebpAnimMuxer.extractFrameSubChunks(WebpStickerEngine.compressSingleWebp(frame, QUALITY), FRAME_MS))
      frame.recycle()
    }
    require(frames.size >= MIN_PHOTOS) { "Die Fotos konnten nicht gelesen werden." }
    val bytes = WebpAnimMuxer.muxAnimatedWebp(frames, canvasW, canvasH)
    val dir = File(context.cacheDir, DIR).apply { mkdirs() }
    dir.listFiles()?.forEach { it.delete() }
    return File(dir, "slideshow_${System.currentTimeMillis()}.webp").apply { writeBytes(bytes) }
  }
}
