package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.net.Uri
import java.io.File
import java.io.FileOutputStream

/**
 * "Freistellen": removes the background of a still image with ML Kit Subject Segmentation.
 * Runs fully on the device through Google Play services; no account or payment needed. The recognition
 * itself lives in a helper process ([SubjectFinder]): it is not ours and may crash.
 */
object SubjectCutout {

  class Result(
    val file: File,
    val width: Int,
    val height: Int,
    /** Subject box with a small margin, as a crop suggestion. */
    val bounds: CutoutGeometry.SubjectBounds?,
    /** Every subject on its own, biggest first; empty when only a part of the picture was searched. */
    val subjects: List<FoundSubject> = emptyList()
  )

  class CutoutException(val code: String, message: String) : Exception(message)

  /**
   * Finds the subjects of a photo, each one on its own ([FoundSubject]), and writes the finished cut-out of all
   * of them (edge smoothed with [smooth], [CutoutEdge]). Blocking; call from a worker thread.
   */
  fun create(context: Context, uri: Uri, smooth: Int): Result = CutoutTurn.take { find(context, uri, smooth) }

  private fun find(context: Context, uri: Uri, smooth: Int): Result {
    val source = CutoutSource.read(context, uri)
    val w = source.width
    val h = source.height
    try {
      val found = recognise(context, source, each = true, timeout = CREATE_TIMEOUT_S)
      val small = found.foreground ?: throw nothingFound()
      val scale = small.width.toFloat() / w
      val foreground = Bitmap.createScaledBitmap(small, w, h, true)
      val argb = source.pixels(0, 0, w, h)
      withAlphaOf(argb, foreground)
      if (foreground !== small) foreground.recycle()
      MaskCleanup.apply(argb, w, h)
      val bounds = CutoutGeometry.alphaBounds(argb, w, h) ?: throw nothingFound()
      val dir = cutoutDir(context)
      val key = hash("$uri|${System.nanoTime()}")
      val parts = found.subjects.ifEmpty { SubjectParts.apart(small) }
      val subjects = SubjectParts.write(dir, key, argb, w, h, parts, scale)
      CutoutEdge.finish(argb, w, h, smooth)
      val out = File(dir, "cutout_$key.png")
      writePng(argb, w, h, out)
      return Result(out, w, h, CutoutGeometry.padded(bounds), subjects)
    } finally {
      source.recycle()
    }
  }

  /** Cuts out [crop] (or everything) of one frame in one piece, as every frame of a video is cut. Blocking. */
  fun createFrame(context: Context, uri: Uri, crop: FloatArray?, fast: Boolean): Result =
    CutoutTurn.take { findInFrame(context, uri, crop, fast) }

  private fun findInFrame(context: Context, uri: Uri, crop: FloatArray?, fast: Boolean): Result {
    val source = MediaFrames.decodeOrientedBitmap(context, uri)
      ?: throw CutoutException("CUTOUT_READ", "Bild konnte nicht gelesen werden.")
    try {
      val foreground = segmentPart(context, source, segmentBox(source, crop), fast, CREATE_TIMEOUT_S)
        ?.let { finishFrame(it, source) } ?: throw nothingFound()
      val w = foreground.width
      val h = foreground.height
      val bounds = CutoutGeometry.alphaBounds(foreground.pixels(0, 0, w, h), w, h)
        ?: run {
          foreground.recycle()
          throw nothingFound()
        }
      val out = File(cutoutDir(context), "cutout_${hash("$uri|$fast|${crop?.joinToString()}")}.png")
      FileOutputStream(out).use { foreground.compress(Bitmap.CompressFormat.PNG, 100, it) }
      foreground.recycle()
      return Result(out, w, h, CutoutGeometry.padded(bounds))
    } finally {
      source.recycle()
    }
  }

  private const val CREATE_TIMEOUT_S = 60L

  private fun nothingFound() = CutoutException("CUTOUT_EMPTY", "Kein Motiv erkannt.")

  private fun notReady() = CutoutException(
    "CUTOUT_UNAVAILABLE",
    "Freistellen ist gerade nicht verfügbar. Es braucht Google Play-Dienste und lädt beim " +
      "ersten Mal kurz nach. Bitte gleich nochmal versuchen."
  )

  private fun crashed() = CutoutException(
    CRASHED,
    "Die Motiverkennung von Google ist abgestürzt. Bitte gleich nochmal versuchen."
  )

  private const val CRASHED = "CUTOUT_CRASHED"

  /** What is in [bmp]; the masks have the size of [CutoutGeometry.segmentInputSize]. */
  private fun recognise(
    context: Context,
    bmp: Bitmap,
    each: Boolean = false,
    fast: Boolean = false,
    timeout: Long
  ): SubjectsFound {
    val (w, h) = CutoutGeometry.segmentInputSize(bmp.width, bmp.height, fast)
    val input = Bitmap.createScaledBitmap(bmp, w, h, true)
    try {
      return SubjectFinder.shared.find(context, input, each, timeout) ?: throw notReady()
    } catch (_: SubjectFinder.HelperCrash) {
      throw crashed()
    } finally {
      if (input !== bmp) input.recycle()
    }
  }

  /** The subject of [part] on its own (alpha = subject), or null; for "Umkreisen → Nur Motiv". Blocking. */
  fun foregroundOf(context: Context, part: Bitmap): Bitmap? =
    CutoutTurn.take { recognise(context, part, timeout = RING_TIMEOUT_S).foreground }

  private const val RING_TIMEOUT_S = 30L

  private const val FRAME_TIMEOUT_S = 15L
  private const val FAIL_FAST_FRAMES = 3

  private fun unavailableMessage(e: Exception?): String =
    if (e is CutoutException && e.code == "CUTOUT_EMPTY") {
      "In der Animation wurde kein Motiv erkannt."
    } else {
      "Freistellen ist gerade nicht verfügbar. Beim ersten Mal laden die Google Play-Dienste das Modell. " +
        "Bitte in ein paar Minuten erneut versuchen."
    }

  /**
   * "Freistellen" for videos and GIFs: every frame cut out on its own.
   * With a [crop] (x, y, width, height normalized) only that part plus a small margin goes to
   * ML Kit ([CutoutGeometry.segmentBox]), so a screen recording's app around the GIF does not
   * pull the segmenter off the subject; the result sits at the same place in a full-size frame.
   * A frame that fails reuses the previous result instead of flashing empty.
   * The input bitmaps are recycled. Blocking; [onFrame] gets (done, total).
   */
  fun cutFrames(
    context: Context,
    frames: List<Pair<Bitmap, Int>>,
    crop: FloatArray? = null,
    fast: Boolean = false,
    onFrame: (Int, Int) -> Unit = { _, _ -> }
  ): List<Pair<Bitmap, Int>> = CutoutTurn.take { cutAll(context, frames, crop, fast, onFrame) }

  private fun cutAll(
    context: Context,
    frames: List<Pair<Bitmap, Int>>,
    crop: FloatArray?,
    fast: Boolean,
    onFrame: (Int, Int) -> Unit
  ): List<Pair<Bitmap, Int>> {
    val out = ArrayList<Pair<Bitmap, Int>>(frames.size)
    var failedInARow = 0
    var firstError: Exception? = null
    try {
      frames.forEachIndexed { i, (bmp, dur) ->
        val fg = try {
          val result = segmentPart(context, bmp, segmentBox(bmp, crop), fast)
            ?: throw CutoutException("CUTOUT_EMPTY", "Kein Motiv erkannt.")
          failedInARow = 0
          finishFrame(result, bmp)
        } catch (e: Exception) {
          if (firstError == null) firstError = e
          failedInARow++
          // Each crash costs a second or two: a whole video of them would take forever.
          if (failedInARow >= FAIL_FAST_FRAMES && e is CutoutException && e.code == CRASHED) throw e
          null
        }
        // The first frames all fail: ML Kit is missing or still loading. Stop instead of
        // making a fully transparent sticker after a long wait.
        if (failedInARow >= FAIL_FAST_FRAMES && failedInARow == i + 1) {
          throw CutoutException("CUTOUT_UNAVAILABLE", unavailableMessage(firstError))
        }
        val previous = out.lastOrNull()?.first
        val frame = fg
          ?: previous?.takeIf { it.width == bmp.width && it.height == bmp.height }?.copy(Bitmap.Config.ARGB_8888, false)
          ?: Bitmap.createBitmap(bmp.width, bmp.height, Bitmap.Config.ARGB_8888)
        if (frame !== bmp && !bmp.isRecycled) bmp.recycle()
        out.add(frame to dur)
        onFrame(i + 1, frames.size)
      }
      if (out.isNotEmpty() && failedInARow == out.size) {
        throw CutoutException("CUTOUT_UNAVAILABLE", unavailableMessage(firstError))
      }
      return out
    } catch (e: Exception) {
      out.forEach { (b, _) -> if (!b.isRecycled) b.recycle() }
      frames.forEach { (b, _) -> if (!b.isRecycled) b.recycle() }
      throw e
    }
  }

  /** Smooths the edge of a cut-out video frame and takes the old background's colour out of it. */
  private fun finishFrame(cut: Bitmap, frame: Bitmap): Bitmap {
    val w = frame.width
    val h = frame.height
    if (cut.width != w || cut.height != h) return cut
    val argb = frame.pixels(0, 0, w, h)
    withAlphaOf(argb, cut)
    CutoutEdge.finish(argb, w, h, smooth = 0)
    cut.recycle()
    return Bitmap.createBitmap(argb, w, h, Bitmap.Config.ARGB_8888)
  }

  private fun segmentBox(bmp: Bitmap, crop: FloatArray?): CutoutGeometry.PixelBox? =
    crop?.let { CutoutGeometry.segmentBox(bmp.width, bmp.height, it[0], it[1], it[2], it[3]) }

  /** Cuts out [bmp], or only its [box] (placed back at its spot in a full-size frame). */
  private fun segmentPart(
    context: Context,
    bmp: Bitmap,
    box: CutoutGeometry.PixelBox?,
    fast: Boolean,
    timeout: Long = FRAME_TIMEOUT_S
  ): Bitmap? {
    val part = if (box != null) Bitmap.createBitmap(bmp, box.left, box.top, box.width, box.height) else bmp
    try {
      val cut = recognise(context, part, fast = fast, timeout = timeout).foreground ?: return null
      if (box == null && cut.width == bmp.width && cut.height == bmp.height) return cut
      return placeInFrame(cut, box ?: CutoutGeometry.PixelBox(0, 0, bmp.width, bmp.height), bmp.width, bmp.height)
    } finally {
      if (part !== bmp && !part.isRecycled) part.recycle()
    }
  }

  /** [cut] (the cut-out of [box]) drawn at its place in a transparent [w]×[h] frame; recycles [cut]. */
  private fun placeInFrame(cut: Bitmap, box: CutoutGeometry.PixelBox, w: Int, h: Int): Bitmap {
    val full = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val dst = Rect(box.left, box.top, box.left + box.width, box.top + box.height)
    Canvas(full).drawBitmap(cut, null, dst, Paint(Paint.FILTER_BITMAP_FLAG))
    cut.recycle()
    return full
  }
}
