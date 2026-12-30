package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import com.frieb.wasticker.render.StickerGeometry
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Fast (< 15ms) local computer-vision crop detector tuned for:
 *  1) TikTok comment sticker/GIF preview bottom sheets (Light & Dark mode)
 *  2) Letterboxed screenshots (uniform top/bottom bars)
 * Screen recordings first look for the area that moves (the GIF), see [RegionFinder].
 * [detectAtPoint] finds the block around a point the user tapped.
 */
object SmartCropDetector {

  data class SuggestedCrop(
    val x: Float,
    val y: Float,
    val width: Float,
    val height: Float,
    val detectedTikTokSheet: Boolean,
    val removedBorderPx: Int = 0,
    /** Other moving areas of a recording, for a tap or "Auto" once more. */
    val others: List<SuggestedCrop> = emptyList()
  )

  /** So many other areas are offered; more would only be small animations of the app. */
  private const val MAX_OTHERS = 3

  /** Width the frames are scaled to for motion and tap detection. */
  private const val SCAN_WIDTH = 270

  fun detectForUri(context: Context, uri: Uri, kind: String): SuggestedCrop {
    if (kind == "video") {
      try {
        detectMotion(context, uri)?.let { return it }
      } catch (_: Exception) {
        // fall back to the first frame below
      }
    }
    val bmp: Bitmap? = try {
      if (kind == "video") {
        val retriever = MediaMetadataRetriever()
        try {
          if (uri.scheme == "file" && uri.path != null) {
            retriever.setDataSource(uri.path)
          } else {
            retriever.setDataSource(context, uri)
          }
          retriever.getFrameAtTime(0L, MediaMetadataRetriever.OPTION_CLOSEST_SYNC)
        } finally {
          try {
            retriever.release()
          } catch (_: Exception) {}
        }
      } else {
        cropBitmap(context, uri)
      }
    } catch (_: Exception) {
      null
    }

    if (bmp == null) {
      return SuggestedCrop(0f, 0f, 1f, 1f, false)
    }
    return try {
      detectFromBitmap(bmp)
    } finally {
      if (!bmp.isRecycled) bmp.recycle()
    }
  }

  fun detectFromBitmap(source: Bitmap): SuggestedCrop {
    val origW = source.width.coerceAtLeast(1)
    val origH = source.height.coerceAtLeast(1)
    val aspect = origH.toFloat() / origW.toFloat()

    // Downscale to ~260px wide for ultra-fast pixel scanning
    val maxDim = 560f
    val scale = min(1f, maxDim / max(origW, origH).toFloat())
    val w = (origW * scale).roundToInt().coerceAtLeast(32)
    val h = (origH * scale).roundToInt().coerceAtLeast(32)
    val small = if (w != origW || h != origH) {
      Bitmap.createScaledBitmap(source, w, h, true)
    } else {
      source
    }

    return try {
      refine(detectRaw(small, aspect), source)
    } finally {
      if (small !== source && !small.isRecycled) small.recycle()
    }
  }

  /** Pixels of a bitmap scaled to [SCAN_WIDTH] wide; recycles nothing. */
  private class Scan(val px: IntArray, val w: Int, val h: Int, val atMs: Long)

  private fun scan(src: Bitmap, atMs: Long = 0): Scan {
    val w = min(SCAN_WIDTH, src.width).coerceAtLeast(16)
    val h = (src.height.toFloat() * w / src.width).roundToInt().coerceAtLeast(16)
    val small = Bitmap.createScaledBitmap(src, w, h, true)
    val px = IntArray(w * h)
    small.getPixels(px, 0, w, 0, 0, w, h)
    if (small !== src) small.recycle()
    return Scan(px, w, h, atMs)
  }

  /** A frame scaled down by the decoder where possible (much faster than full size). */
  internal fun frameAt(retriever: MediaMetadataRetriever, ms: Long): Bitmap? {
    val us = max(0L, ms) * 1000L
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      val vw = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)?.toIntOrNull() ?: 0
      val vh = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)?.toIntOrNull() ?: 0
      if (vw > 0 && vh > 0) {
        val w = min(SCAN_WIDTH * 2, vw)
        val h = (vh.toFloat() * w / vw).roundToInt().coerceAtLeast(1)
        return retriever.getScaledFrameAtTime(us, MediaMetadataRetriever.OPTION_CLOSEST, w, h)
      }
    }
    return retriever.getFrameAtTime(us, MediaMetadataRetriever.OPTION_CLOSEST)
  }

  /** Last recording scanned for motion, so a tap does not read all frames again. */
  private var motionCache: Pair<String, List<Scan>>? = null

  private fun cachedVideoFrames(context: Context, uri: Uri): List<Scan> {
    val key = uri.toString()
    motionCache?.let { (k, frames) -> if (k == key) return frames }
    val frames = scanVideoFrames(context, uri, 10)
    motionCache = key to frames
    return frames
  }

  internal fun openRetriever(context: Context, uri: Uri): MediaMetadataRetriever =
    MediaMetadataRetriever().apply {
      if (uri.scheme == "file" && uri.path != null) setDataSource(uri.path) else setDataSource(context, uri)
    }

  /** Up to [count] frames spread over the recording, scaled for scanning. */
  private fun scanVideoFrames(context: Context, uri: Uri, count: Int): List<Scan> {
    val retriever = openRetriever(context, uri)
    try {
      val durMs = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L
      if (durMs <= 0L) return emptyList()
      val out = ArrayList<Scan>(count)
      for (i in 0 until count) {
        val tMs = (durMs * (0.05 + 0.9 * i / max(1, count - 1))).toLong()
        val bmp = frameAt(retriever, tMs) ?: continue
        val sc = scan(bmp, tMs)
        bmp.recycle()
        if (out.isEmpty() || (sc.w == out[0].w && sc.h == out[0].h)) out.add(sc)
      }
      return out
    } finally {
      try {
        retriever.release()
      } catch (_: Exception) {}
    }
  }

  private fun toCrop(box: RegionFinder.Box, w: Int, h: Int, fromMotion: Boolean): SuggestedCrop =
    SuggestedCrop(
      box.left.toFloat() / w,
      box.top.toFloat() / h,
      box.width.toFloat() / w,
      box.height.toFloat() / h,
      fromMotion
    )

  /** The moving areas of a screen recording, each grown to the screen background around it. */
  private fun detectMotion(context: Context, uri: Uri): SuggestedCrop? {
    val frames = cachedVideoFrames(context, uri)
    if (frames.size < 3) return null
    val mid = frames[frames.size / 2]
    val bg = RegionFinder.backgroundColors(mid.px, mid.w, mid.h)
    val areas = ArrayList<RegionFinder.Box>()
    for (box in RegionFinder.motionBoxes(frames.map { it.px }, mid.w, mid.h)) {
      val grown = RegionFinder.growToBackground(mid.px, mid.w, mid.h, box, gap = 3, bg = bg)
      if (areas.none { it.sameAs(grown) }) areas.add(grown)
    }
    if (areas.isEmpty()) return null
    val crops = refineVideoCrops(
      context,
      uri,
      mid.atMs,
      areas.take(1 + MAX_OTHERS).map { toCrop(it, mid.w, mid.h, true) },
      mid.w,
      mid.h
    )
    return crops.first().copy(others = crops.drop(1))
  }

  /**
   * The frame around a tapped point ([nx], [ny] from 0 to 1 on the media). Videos use the frame
   * at [atMs]; when the tap lies in the moving area, that area wins.
   */
  fun detectAtPoint(context: Context, uri: Uri, kind: String, nx: Float, ny: Float, atMs: Long): SuggestedCrop? {
    if (kind == "video") {
      val frames = try {
        cachedVideoFrames(context, uri)
      } catch (_: Exception) {
        emptyList()
      }
      if (frames.size >= 3) {
        val f0 = frames[0]
        val box = RegionFinder.motionBoxes(frames.map { it.px }, f0.w, f0.h)
          .firstOrNull { it.contains((nx * f0.w).toInt(), (ny * f0.h).toInt()) }
        if (box != null) {
          val bg = RegionFinder.backgroundColors(f0.px, f0.w, f0.h)
          val grown = RegionFinder.growToBackground(f0.px, f0.w, f0.h, box, gap = 3, bg = bg)
          return refineVideoCrops(context, uri, atMs, listOf(toCrop(grown, f0.w, f0.h, true)), f0.w, f0.h).first()
        }
      }
    }
    val picked: Bitmap? = if (kind == "video") {
      fullFrameAt(context, uri, atMs)
    } else {
      cropBitmap(context, uri)
    }
    val bmp = picked ?: return null
    return try {
      val sc = scan(bmp)
      val box = RegionFinder.tapBox(sc.px, sc.w, sc.h, (nx * sc.w).toInt(), (ny * sc.h).toInt())
      if (box.width < sc.w * 0.05f || box.height < sc.h * 0.03f) {
        null
      } else {
        refine(toCrop(box, sc.w, sc.h, false), bmp)
      }
    } finally {
      if (!bmp.isRecycled) bmp.recycle()
    }
  }

  private fun cropBitmap(context: Context, uri: Uri): Bitmap? = try {
    MediaFrames.decodeOrientedBitmap(context, uri, Int.MAX_VALUE)
  } catch (_: OutOfMemoryError) {
    MediaFrames.decodeOrientedBitmap(context, uri)
  }

  private fun fullFrameAt(context: Context, uri: Uri, atMs: Long): Bitmap? {
    val retriever = openRetriever(context, uri)
    return try {
      retriever.getFrameAtTime(atMs.coerceAtLeast(0) * 1000, MediaMetadataRetriever.OPTION_CLOSEST)
    } finally {
      try {
        retriever.release()
      } catch (_: Exception) {}
    }
  }

  /** Sets the edges of [crops] in the full-size frame at [atMs]. */
  private fun refineVideoCrops(
    context: Context,
    uri: Uri,
    atMs: Long,
    crops: List<SuggestedCrop>,
    scanWidth: Int,
    scanHeight: Int
  ): List<SuggestedCrop> {
    val frame = try {
      fullFrameAt(context, uri, atMs)
    } catch (_: Exception) {
      null
    }
    return if (frame == null) {
      crops.map { snapNearSquare(it, scanWidth, scanHeight) }
    } else {
      try {
        crops.map { refine(it, frame) }
      } finally {
        frame.recycle()
      }
    }
  }

  private fun refine(crop: SuggestedCrop, source: Bitmap): SuggestedCrop {
    val w = source.width
    val h = source.height
    val box = RegionFinder.Box(
      (crop.x * w).roundToInt(),
      (crop.y * h).roundToInt(),
      ((crop.x + crop.width) * w).roundToInt().coerceAtMost(w),
      ((crop.y + crop.height) * h).roundToInt().coerceAtMost(h)
    )
    val refined = EdgeRefine.refine(w, h, box, source::getPixel)
    val removed = maxOf(
      refined.left - box.left,
      refined.top - box.top,
      box.right - refined.right,
      box.bottom - refined.bottom
    )
    return snapNearSquare(
      toCrop(refined, w, h, crop.detectedTikTokSheet).copy(removedBorderPx = removed.coerceAtLeast(0)),
      w,
      h
    )
  }

  /** Square-ish results become exact squares, so the 512×512 sticker has no empty edge. */
  private fun snapNearSquare(crop: SuggestedCrop, srcW: Int, srcH: Int): SuggestedCrop {
    val snapped = StickerGeometry.snapNearSquare(
      StickerGeometry.NormCrop(crop.x, crop.y, crop.width, crop.height),
      srcW,
      srcH
    )
    return crop.copy(x = snapped.x, y = snapped.y, width = snapped.width, height = snapped.height)
  }

  private fun detectRaw(small: Bitmap, aspect: Float): SuggestedCrop {
    // 1. Check for TikTok sticker/GIF preview sheet on vertical phone screenshots
    if (aspect > 1.55f) {
      val tikTokRect = detectTikTokStickerSheet(small)
      if (tikTokRect != null) return tikTokRect
    }

    // The full-resolution pass checks the actual borders of other images.
    return SuggestedCrop(0f, 0f, 1f, 1f, false)
  }

  private fun detectTikTokStickerSheet(bmp: Bitmap): SuggestedCrop? {
    val w = bmp.width
    val h = bmp.height
    val pixels = IntArray(w * h)
    bmp.getPixels(pixels, 0, w, 0, 0, w, h)

    // Look for the uniform sheet background (pure white or TikTok dark) starting in y = 34%..54%
    val yScanStart = (h * 0.34f).toInt()
    val yScanEnd = (h * 0.54f).toInt()
    val leftMarginStart = (w * 0.06f).toInt()
    val leftMarginEnd = (w * 0.16f).toInt()
    val rightMarginStart = (w * 0.84f).toInt()
    val rightMarginEnd = (w * 0.94f).toInt()

    var sheetTopY = -1
    var bgColor = Color.WHITE

    for (y in yScanStart until yScanEnd) {
      val rowOff = y * w
      val ref = pixels[rowOff + leftMarginStart]
      if (!isLikelySheetBg(ref)) continue

      var uniform = true
      for (x in leftMarginStart until leftMarginEnd) {
        if (colorDist(pixels[rowOff + x], ref) > 16) {
          uniform = false
          break
        }
      }
      if (!uniform) continue
      for (x in rightMarginStart until rightMarginEnd) {
        if (colorDist(pixels[rowOff + x], ref) > 16) {
          uniform = false
          break
        }
      }
      if (uniform) {
        // Confirm at least 5 consecutive rows share this clean margin color
        var okRows = 1
        for (dy in 1..5) {
          val ny = y + dy
          if (ny >= h) break
          if (colorDist(pixels[ny * w + leftMarginStart], ref) <= 16 &&
            colorDist(pixels[ny * w + rightMarginEnd - 1], ref) <= 16
          ) {
            okRows++
          }
        }
        if (okRows >= 5) {
          sheetTopY = y
          bgColor = ref
          break
        }
      }
    }

    if (sheetTopY < 0) return null

    // Search strictly inside the centered sticker area:
    // below the top flag / X row (+6.5% height) and above the Teilen/Speichern buttons (~73% height)
    val searchTop = (sheetTopY + (h * 0.065f).toInt()).coerceIn(0, h - 1)
    val searchBottom = (h * 0.735f).toInt().coerceIn(searchTop + 1, h)
    val searchLeft = (w * 0.06f).toInt()
    val searchRight = (w * 0.94f).toInt()

    val rowCounts = IntArray(h)
    val colCounts = IntArray(w)
    val fgThresh = 26

    for (y in searchTop until searchBottom) {
      val rowOff = y * w
      var rc = 0
      for (x in searchLeft until searchRight) {
        if (colorDist(pixels[rowOff + x], bgColor) > fgThresh) {
          rc++
        }
      }
      rowCounts[y] = rc
    }

    // Find the main contiguous vertical band with substantial width (>= 14% of screen width)
    val minRowPixels = (w * 0.14f).toInt().coerceAtLeast(8)
    var bestTop = -1
    var bestBottom = -1
    var curTop = -1
    var gapAllowed = 0

    for (y in searchTop until searchBottom) {
      if (rowCounts[y] >= minRowPixels) {
        if (curTop < 0) curTop = y
        gapAllowed = 0
      } else if (curTop >= 0) {
        gapAllowed++
        if (gapAllowed > (h * 0.025f).toInt().coerceAtLeast(4)) {
          val curBottom = y - gapAllowed
          if (curBottom - curTop > bestBottom - bestTop) {
            bestTop = curTop
            bestBottom = curBottom
          }
          curTop = -1
          gapAllowed = 0
        }
      }
    }
    if (curTop >= 0) {
      val curBottom = searchBottom - 1 - gapAllowed
      if (curBottom - curTop > bestBottom - bestTop) {
        bestTop = curTop
        bestBottom = curBottom
      }
    }

    if (bestTop < 0 || bestBottom - bestTop < (h * 0.07f).toInt()) return null

    // Compute horizontal bounds within [bestTop..bestBottom]
    val bandHeight = (bestBottom - bestTop + 1).coerceAtLeast(1)
    val minColPixels = (bandHeight * 0.12f).toInt().coerceAtLeast(3)

    for (x in searchLeft until searchRight) {
      var cc = 0
      for (y in bestTop..bestBottom) {
        if (colorDist(pixels[y * w + x], bgColor) > fgThresh) cc++
      }
      colCounts[x] = cc
    }

    var bestLeft = -1
    var bestRight = -1
    for (x in searchLeft until searchRight) {
      if (colCounts[x] >= minColPixels) {
        if (bestLeft < 0) bestLeft = x
        bestRight = x
      }
    }

    if (bestLeft < 0 || bestRight - bestLeft < (w * 0.16f).toInt()) return null

    // Verify it is roughly centered horizontally (as TikTok sticker previews always are)
    val centerNorm = ((bestLeft + bestRight) / 2f) / w.toFloat()
    if (centerNorm !in 0.32f..0.68f) return null

    val nx = (bestLeft.toFloat() / w.toFloat()).coerceIn(0f, 0.9f)
    val ny = (bestTop.toFloat() / h.toFloat()).coerceIn(0f, 0.9f)
    val nw = ((bestRight - bestLeft + 1).toFloat() / w.toFloat()).coerceIn(0.1f, 1f - nx)
    val nh = ((bestBottom - bestTop + 1).toFloat() / h.toFloat()).coerceIn(0.06f, 1f - ny)

    return SuggestedCrop(nx, ny, nw, nh, true)
  }

  private fun isLikelySheetBg(color: Int): Boolean {
    val r = Color.red(color)
    val g = Color.green(color)
    val b = Color.blue(color)
    val maxC = max(r, max(g, b))
    val minC = min(r, min(g, b))
    // Must be neutral (low saturation) and either very light (white sheet) or very dark (dark sheet)
    if (maxC - minC > 22) return false
    val luma = (r + g + b) / 3
    return luma >= 232 || luma <= 48
  }

  private fun colorDist(c1: Int, c2: Int): Int {
    val dr = abs(Color.red(c1) - Color.red(c2))
    val dg = abs(Color.green(c1) - Color.green(c2))
    val db = abs(Color.blue(c1) - Color.blue(c2))
    return max(dr, max(dg, db))
  }
}
