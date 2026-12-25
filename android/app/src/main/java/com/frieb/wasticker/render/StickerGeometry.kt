package com.frieb.wasticker.render

import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Pure sticker math used by [WebpStickerEngine]: crop/layout geometry, meme
 * text wrapping, frame subsampling and timing. No Android imports, so it is
 * covered by plain JVM unit tests (StickerGeometryTest).
 */
object StickerGeometry {

  const val STICKER_SIZE = 512

  /** Where a crop of the source lands on the 512×512 sticker canvas. */
  data class StickerLayout(
    val srcLeft: Int,
    val srcTop: Int,
    val srcRight: Int,
    val srcBottom: Int,
    val dstLeft: Float,
    val dstTop: Float,
    val dstWidth: Float,
    val dstHeight: Float,
    val cornerRadius: Float,
    val hasBorder: Boolean,
    val borderStrokeWidth: Float
  )

  /**
   * Fits the normalized crop of a [srcWidth]×[srcHeight] source centered into
   * the sticker, leaving room for the border stroke.
   */
  fun computeLayout(
    srcWidth: Int,
    srcHeight: Int,
    cropX: Float,
    cropY: Float,
    cropWidth: Float,
    cropHeight: Float,
    cornerRadiusRatio: Float,
    borderStyle: String,
    borderWidthPx: Int,
    extraMargin: Float = 0f
  ): StickerLayout {
    val srcW = srcWidth.coerceAtLeast(1)
    val srcH = srcHeight.coerceAtLeast(1)

    val cx = cropX.coerceIn(0f, 0.98f)
    val cy = cropY.coerceIn(0f, 0.98f)
    val cw = cropWidth.coerceIn(0.02f, 1f - cx)
    val ch = cropHeight.coerceIn(0.02f, 1f - cy)

    val srcLeft = (cx * srcW).roundToInt().coerceIn(0, srcW - 1)
    val srcTop = (cy * srcH).roundToInt().coerceIn(0, srcH - 1)
    val srcRight = ((cx + cw) * srcW).roundToInt().coerceIn(srcLeft + 1, srcW)
    val srcBottom = ((cy + ch) * srcH).roundToInt().coerceIn(srcTop + 1, srcH)

    val cropW = (srcRight - srcLeft).toFloat()
    val cropH = (srcBottom - srcTop).toFloat()

    val hasBorder = borderStyle != "none" && borderWidthPx > 0
    val strokeW = if (hasBorder) borderWidthPx.toFloat().coerceIn(2f, 28f) else 0f

    // Leave margin for stroke so outer edge never gets clipped at 0 or 512
    val margin = if (hasBorder) (strokeW / 2f + 2f + extraMargin) else 0f
    val maxAvail = STICKER_SIZE - margin * 2f

    val scale = min(maxAvail / cropW, maxAvail / cropH)
    val dstW = (cropW * scale).coerceAtLeast(4f)
    val dstH = (cropH * scale).coerceAtLeast(4f)
    val dstLeft = (STICKER_SIZE - dstW) / 2f
    val dstTop = (STICKER_SIZE - dstH) / 2f

    val minSide = min(dstW, dstH)
    val radius = (minSide * cornerRadiusRatio.coerceIn(0f, 0.5f)).coerceAtLeast(0f)

    return StickerLayout(
      srcLeft = srcLeft,
      srcTop = srcTop,
      srcRight = srcRight,
      srcBottom = srcBottom,
      dstLeft = dstLeft,
      dstTop = dstTop,
      dstWidth = dstW,
      dstHeight = dstH,
      cornerRadius = radius,
      hasBorder = hasBorder,
      borderStrokeWidth = strokeW
    )
  }

  /** A normalized crop rectangle (all values 0..1 of the source size). */
  data class NormCrop(val x: Float, val y: Float, val width: Float, val height: Float)

  /** Crops whose pixel aspect is within this factor of 1:1 count as "meant to be square". */
  const val SQUARE_SNAP_TOLERANCE = 1.15f

  /**
   * Stickers are 512×512 and a non-square crop is fitted inside with transparent strips, so a
   * crop that is almost square (a 480×498 GIF, a detected preview a few pixels too wide) leaves a
   * thin empty edge. This shrinks the longer side of such a crop, centered, to an exact square in
   * source pixels. Crops that are clearly not square are returned unchanged.
   */
  fun snapNearSquare(crop: NormCrop, srcWidth: Int, srcHeight: Int): NormCrop {
    val srcW = srcWidth.coerceAtLeast(1).toFloat()
    val srcH = srcHeight.coerceAtLeast(1).toFloat()
    val pxW = crop.width * srcW
    val pxH = crop.height * srcH
    if (pxW <= 0f || pxH <= 0f) return crop
    val ratio = pxW / pxH
    if (ratio > SQUARE_SNAP_TOLERANCE || ratio < 1f / SQUARE_SNAP_TOLERANCE) return crop
    val side = min(pxW, pxH)
    val newW = side / srcW
    val newH = side / srcH
    return NormCrop(
      x = crop.x + (crop.width - newW) / 2f,
      y = crop.y + (crop.height - newH) / 2f,
      width = newW,
      height = newH
    )
  }

  /**
   * Wraps [text] word by word so no line is wider than [maxW]. Line breaks in the text are kept
   * (an empty line stays empty); a single word wider than [maxW] gets its own line.
   */
  fun wrapText(text: String, maxW: Float, measure: (String) -> Float): List<String> {
    val lines = mutableListOf<String>()
    for (paragraph in text.split('\n')) {
      val words = paragraph.split(' ').filter { it.isNotEmpty() }
      if (words.isEmpty()) {
        lines.add("")
        continue
      }
      var current = words[0]
      for (word in words.drop(1)) {
        val candidate = "$current $word"
        if (measure(candidate) <= maxW) {
          current = candidate
        } else {
          lines.add(current)
          current = word
        }
      }
      lines.add(current)
    }
    return lines
  }

  /** Text size and wrapped lines of a meme text that fills its box. */
  data class TextFit(val size: Float, val lines: List<String>)

  /**
   * Largest text size (between [minSize] and [maxSize]) at which [text], wrapped at [boxW], fits
   * into [boxW]×[boxH]. [measure] returns a string's width at a given text size.
   */
  fun fitText(
    text: String,
    boxW: Float,
    boxH: Float,
    minSize: Float = 6f,
    maxSize: Float = 400f,
    measure: (String, Float) -> Float
  ): TextFit {
    fun layout(size: Float): List<String> = wrapText(text, boxW) { measure(it, size) }
    fun fits(size: Float, lines: List<String>): Boolean =
      lines.size * size * MemeTextBox.LINE_HEIGHT <= boxH && lines.all { measure(it, size) <= boxW }

    var lo = minSize
    var hi = maxSize
    if (!fits(lo, layout(lo))) return TextFit(lo, layout(lo))
    repeat(24) {
      val mid = (lo + hi) / 2f
      if (fits(mid, layout(mid))) lo = mid else hi = mid
    }
    return TextFit(lo, layout(lo))
  }

  /** Shortest frame duration the app writes (WhatsApp allows 8 ms, players stutter below ~20). */
  const val MIN_FRAME_MS = 20
  const val MAX_FRAME_MS = 10_000

  /**
   * Picks at most [maxFrames] frames spread evenly over time, keeping the original timing:
   * each kept frame lasts until the next kept frame starts, so frames are dropped evenly and
   * the total length stays the same. Returns [frames] unchanged if already small enough.
   */
  fun <T> subsampleFrames(frames: List<Pair<T, Int>>, maxFrames: Int): List<Pair<T, Int>> {
    if (frames.size <= maxFrames || maxFrames < 2) return frames
    val starts = IntArray(frames.size)
    var total = 0
    frames.forEachIndexed { i, (_, dur) ->
      starts[i] = total
      total += dur.coerceAtLeast(1)
    }
    val picked = ArrayList<Int>(maxFrames)
    var idx = 0
    for (slot in 0 until maxFrames) {
      val target = (slot.toLong() * total / maxFrames).toInt()
      while (idx + 1 < frames.size && starts[idx + 1] <= target) idx++
      if (picked.isEmpty() || picked.last() != idx) picked.add(idx)
    }
    return picked.mapIndexed { k, i ->
      val end = if (k + 1 < picked.size) starts[picked[k + 1]] else total
      frames[i].first to (end - starts[i]).coerceIn(MIN_FRAME_MS, 10_000)
    }
  }

  /**
   * Merges runs of frames that [same] says look alike into one frame that lasts as long as the
   * whole run (pauses in a GIF, a screen recording that repeats GIF frames). Returns the kept
   * frames and the dropped ones, so the caller can free them.
   */
  fun <T> mergeDuplicateFrames(
    frames: List<Pair<T, Int>>,
    same: (T, T) -> Boolean
  ): Pair<List<Pair<T, Int>>, List<T>> {
    if (frames.size < 2) return frames to emptyList()
    val kept = ArrayList<Pair<T, Int>>(frames.size)
    val dropped = ArrayList<T>()
    for ((frame, dur) in frames) {
      val last = kept.lastOrNull()
      if (last != null && same(last.first, frame)) {
        kept[kept.size - 1] = last.first to (last.second + dur).coerceAtMost(10_000)
        dropped.add(frame)
      } else {
        kept.add(frame to dur)
      }
    }
    // A still image stays as it was, so WhatsApp still treats the sticker as animated.
    if (kept.size < 2) return frames to emptyList()
    return kept to dropped
  }

  /**
   * True when two frame samples (ARGB pixels taken at the same grid points) differ by at most
   * [tolerance] per channel in nearly every point. Lossy video noise stays below the tolerance.
   */
  fun samplesNearlyEqual(a: IntArray, b: IntArray, tolerance: Int = 8, maxOff: Int = 1): Boolean {
    if (a.size != b.size) return false
    var off = 0
    for (i in a.indices) {
      val x = a[i]
      val y = b[i]
      if (x == y) continue
      var worst = 0
      var shift = 0
      while (shift < 32) {
        val d = abs(((x ushr shift) and 0xFF) - ((y ushr shift) and 0xFF))
        if (d > worst) worst = d
        shift += 8
      }
      if (worst > tolerance && ++off > maxOff) return false
    }
    return true
  }

  /** One encode attempt of an animated sticker: at most [maxFrames] frames at WebP [quality]. */
  data class AnimPreset(val maxFrames: Int, val quality: Int)

  /** Frames per second below which an animated sticker starts to look choppy. */
  const val SMOOTH_FPS = 15
  const val MAX_ANIM_FRAMES = 65

  /**
   * Encode attempts in order, "smooth before sharp": first the quality drops with all frames,
   * then frames drop, but not below [SMOOTH_FPS] for [totalMs], and only as a last resort below.
   */
  fun animPresets(totalMs: Int): List<AnimPreset> {
    val smoothFloor = ((totalMs.coerceAtLeast(0).toLong() * SMOOTH_FPS + 999) / 1000).toInt()
      .coerceIn(12, MAX_ANIM_FRAMES)
    val steps = listOf(
      AnimPreset(MAX_ANIM_FRAMES, 74),
      AnimPreset(MAX_ANIM_FRAMES, 58),
      AnimPreset(MAX_ANIM_FRAMES, 44),
      AnimPreset(max(smoothFloor, 50), 38),
      AnimPreset(max(smoothFloor, 38), 34),
      AnimPreset(smoothFloor, 30),
      AnimPreset(26, 30),
      AnimPreset(18, 26),
      AnimPreset(12, 18)
    )
    // Keep only steps that shrink the sticker compared to the step before.
    val out = ArrayList<AnimPreset>()
    for (p in steps) {
      val last = out.lastOrNull()
      val smaller = last == null ||
        (p.maxFrames <= last.maxFrames && p.quality <= last.quality && p != last)
      if (smaller) out.add(p)
    }
    return out
  }

  /**
   * Frames to read from a video clip of [clipMs]: as many as the sticker can hold, up to
   * 30 per second, so short clips play smoothly and long ones use the whole budget.
   */
  fun videoFrameCount(clipMs: Long, maxFrames: Int): Int =
    ((clipMs * 30L) / 1000L).toInt().coerceIn(4, maxFrames)

  /** Playback of an animated sticker as sent by the app ("Trimmen → Abspielen"). */
  const val PLAYBACK_LOOP = "loop"
  const val PLAYBACK_BOUNCE = "bounce"
  const val PLAYBACK_ONCE = "once"
  const val PLAYBACK_BOUNCE_ONCE = "bounceOnce"

  /** "Hin & her", endless or once. */
  fun isBounce(playback: String?): Boolean = playback == PLAYBACK_BOUNCE || playback == PLAYBACK_BOUNCE_ONCE

  /**
   * Frame order for [playback]: [reverse] ("Rückwärts") turns [frames] round first; "bounce" then
   * plays forward and backward (without repeating the first and last frame, so the loop has no
   * stutter); everything else keeps the order.
   */
  fun <T> playbackFrames(frames: List<T>, playback: String?, reverse: Boolean = false): List<T> {
    val ordered = if (reverse) frames.asReversed() else frames
    return if (isBounce(playback) && ordered.size > 2) {
      ordered + ordered.subList(1, ordered.size - 1).asReversed()
    } else {
      ordered
    }
  }

  /** Loop count of the animated WebP: 1 plays once, 0 repeats forever. */
  fun loopCountFor(playback: String?): Int = if (playback == PLAYBACK_ONCE || playback == PLAYBACK_BOUNCE_ONCE) 1 else 0

  /** Playback speed accepted by the renderer. */
  fun clampSpeed(speedMultiplier: Float): Float = speedMultiplier.coerceIn(0.4f, 2.5f)

  /** Uniform frame duration of the in-app preview loop (33..500 ms). */
  fun previewFrameDurationMs(frameDurationsMs: List<Int>, safeSpeed: Float): Int {
    val totalRawMs = frameDurationsMs.sum().coerceAtLeast(300)
    return ((totalRawMs.toFloat() / frameDurationsMs.size.toFloat()) / safeSpeed)
      .roundToInt()
      .coerceIn(33, 500)
  }

  /** Index into [frameCount] frames for thumbnail [i] of [count], spread evenly. */
  fun thumbnailFrameIndex(i: Int, count: Int, frameCount: Int): Int =
    ((i.toFloat() / max(1, count - 1)) * (frameCount - 1))
      .roundToInt()
      .coerceIn(0, frameCount - 1)

  fun isGifHeader(bytes: ByteArray): Boolean {
    if (bytes.size < 6) return false
    val hdr = String(bytes, 0, 6, Charsets.US_ASCII)
    return hdr == "GIF87a" || hdr == "GIF89a"
  }

  /**
   * Where the whole picture ([srcW]×[srcH]) lies on the sticker when its part [src] (left, top,
   * right, bottom in picture px) is drawn into [dst] (sticker px): left, top, right, bottom.
   */
  fun pictureRect(srcW: Int, srcH: Int, src: FloatArray, dst: FloatArray): FloatArray {
    val sx = (dst[2] - dst[0]) / max(1f, src[2] - src[0])
    val sy = (dst[3] - dst[1]) / max(1f, src[3] - src[1])
    return floatArrayOf(
      dst[0] - src[0] * sx,
      dst[1] - src[1] * sy,
      dst[0] + (srcW - src[0]) * sx,
      dst[1] + (srcH - src[1]) * sy
    )
  }
}
