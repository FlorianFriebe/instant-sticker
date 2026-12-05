package com.frieb.wasticker

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.media.MediaMetadataRetriever
import android.net.Uri
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Fast (< 15ms) local computer-vision crop detector tuned for:
 *  1) TikTok comment sticker/GIF preview bottom sheets (Light & Dark mode)
 *  2) Letterboxed screenshots (uniform top/bottom bars)
 */
object SmartCropDetector {

  data class SuggestedCrop(
    val x: Float,
    val y: Float,
    val width: Float,
    val height: Float,
    val detectedTikTokSheet: Boolean
  )

  fun detectForUri(context: Context, uri: Uri, kind: String): SuggestedCrop {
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
          try { retriever.release() } catch (_: Exception) {}
        }
      } else {
        MediaFrames.decodeOrientedBitmap(context, uri)
      }
    } catch (_: Exception) {
      null
    }

    if (bmp == null) {
      return SuggestedCrop(0f, 0f, 1f, 1f, false)
    }
    val tall = bmp.height > bmp.width * SHORT_VIDEO_MIN_ASPECT
    val found = try {
      detectFromBitmap(bmp)
    } finally {
      if (!bmp.isRecycled) bmp.recycle()
    }
    if (found.detectedTikTokSheet || !tall) return found
    // Reels, Shorts, TikTok videos: the file name says which app it was.
    val app = MediaInspector.queryDisplayName(context, uri)?.let { CaptureRules.appFromName(it) }
    if (!CaptureRules.isShortVideoApp(app)) return found
    val c = CaptureRules.SHORT_VIDEO_CROP
    return SuggestedCrop(c[0], c[1], c[2], c[3], false)
  }

  /** Height/width above which a screenshot counts as a full-screen phone video. */
  private const val SHORT_VIDEO_MIN_ASPECT = 1.7f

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
      snapNearSquare(detectRaw(small, aspect), origW, origH)
    } finally {
      if (small !== source && !small.isRecycled) small.recycle()
    }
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

    // 2. Fallback: trim uniform letterbox bars on tall screenshots
    if (aspect > 1.85f) {
      return SuggestedCrop(0.03f, 0.09f, 0.94f, 0.79f, false)
    }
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
