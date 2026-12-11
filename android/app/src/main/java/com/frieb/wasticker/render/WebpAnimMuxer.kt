package com.frieb.wasticker.render

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder

/**
 * RFC 9649 compliant WebP RIFF container parser, animated WebP muxer,
 * and animated WebP frame decoder.
 */
object WebpAnimMuxer {

  private const val ANIMATION_FLAG = 0x00000002
  private const val ALPHA_FLAG = 0x00000010

  // ANMF flags byte: bit 1 = MUX_NO_BLEND (0x02), bit 0 = MUX_DISPOSE_BACKGROUND (0x01)
  private const val ANMF_FLAGS_NO_BLEND_DISPOSE_BG = 0x03

  // No blend, keep the canvas: the next frame only replaces its own rectangle ("bewegte Stellen").
  private const val ANMF_FLAGS_NO_BLEND_KEEP = 0x02

  /**
   * One encoded frame. [width]/[height] 0 = the whole canvas at 0,0. With [keepCanvas] the
   * picture outside the frame's rectangle stays from the frames before ([x], [y] must be even).
   */
  data class FramePayload(
    val subChunks: ByteArray,
    val hasAlpha: Boolean,
    val durationMs: Int,
    val x: Int = 0,
    val y: Int = 0,
    val width: Int = 0,
    val height: Int = 0,
    val keepCanvas: Boolean = false
  )

  data class DecodedWebpFrame(
    val bitmap: Bitmap,
    val durationMs: Int
  )

  fun isWebp(bytes: ByteArray): Boolean {
    if (bytes.size < 12) return false
    return bytes[0] == 'R'.code.toByte() &&
      bytes[1] == 'I'.code.toByte() &&
      bytes[2] == 'F'.code.toByte() &&
      bytes[3] == 'F'.code.toByte() &&
      bytes[8] == 'W'.code.toByte() &&
      bytes[9] == 'E'.code.toByte() &&
      bytes[10] == 'B'.code.toByte() &&
      bytes[11] == 'P'.code.toByte()
  }

  fun isAnimatedWebp(bytes: ByteArray): Boolean {
    if (!isWebp(bytes) || bytes.size < 20) return false
    var offset = 12
    while (offset + 8 <= bytes.size) {
      val fourCC = String(bytes, offset, 4, Charsets.US_ASCII)
      val chunkSize = readLeInt(bytes, offset + 4)
      if (chunkSize < 0 || offset + 8 + chunkSize > bytes.size) break
      if (fourCC == "VP8X" && chunkSize >= 4) {
        val flags = readLeInt(bytes, offset + 8)
        if ((flags and ANIMATION_FLAG) != 0) return true
      }
      if (fourCC == "ANIM" || fourCC == "ANMF") return true
      offset += 8 + chunkSize + (chunkSize and 1)
    }
    return false
  }

  /**
   * Extracts ALPH (optional) + VP8 / VP8L sub-chunks from a single-frame WebP byte array.
   */
  fun extractFrameSubChunks(singleFrameWebp: ByteArray, durationMs: Int): FramePayload {
    require(isWebp(singleFrameWebp)) { "Ungültiger Single-Frame-WebP-Header." }

    var alphChunkWithHeader: ByteArray? = null
    var imageChunkWithHeader: ByteArray? = null
    var hasAlpha = false

    var offset = 12
    while (offset + 8 <= singleFrameWebp.size) {
      val fourCC = String(singleFrameWebp, offset, 4, Charsets.US_ASCII)
      val chunkSize = readLeInt(singleFrameWebp, offset + 4)
      if (chunkSize < 0 || offset + 8 + chunkSize > singleFrameWebp.size) break
      val paddedPayloadLen = chunkSize + (chunkSize and 1)
      val totalChunkLen = 8 + paddedPayloadLen
      val safeEnd = (offset + totalChunkLen).coerceAtMost(singleFrameWebp.size)

      when (fourCC) {
        "VP8X" -> {
          if (chunkSize >= 4) {
            val flags = readLeInt(singleFrameWebp, offset + 8)
            if ((flags and ALPHA_FLAG) != 0) hasAlpha = true
          }
        }
        "ALPH" -> {
          hasAlpha = true
          alphChunkWithHeader = copyExactPaddedChunk(singleFrameWebp, offset, chunkSize)
        }
        "VP8 " -> {
          imageChunkWithHeader = copyExactPaddedChunk(singleFrameWebp, offset, chunkSize)
        }
        "VP8L" -> {
          // VP8L byte 4 bit 4 indicates alpha_is_used
          if (chunkSize >= 5) {
            val b4 = singleFrameWebp[offset + 8 + 4].toInt() and 0xFF
            if ((b4 and 0x10) != 0) hasAlpha = true
          }
          imageChunkWithHeader = copyExactPaddedChunk(singleFrameWebp, offset, chunkSize)
        }
      }
      offset = safeEnd
    }

    val imgChunk = imageChunkWithHeader
      ?: throw IllegalStateException("Kein VP8/VP8L-Bitstream im Frame gefunden.")

    val combined = ByteArrayOutputStream(imgChunk.size + (alphChunkWithHeader?.size ?: 0))
    if (alphChunkWithHeader != null) {
      combined.write(alphChunkWithHeader)
    }
    combined.write(imgChunk)

    return FramePayload(
      subChunks = combined.toByteArray(),
      hasAlpha = hasAlpha,
      durationMs = durationMs.coerceIn(16, 10_000)
    )
  }

  /**
   * Muxes encoded single-frame payloads into an RFC 9649 Animated WebP container.
   */
  fun muxAnimatedWebp(
    frames: List<FramePayload>,
    canvasWidth: Int = 512,
    canvasHeight: Int = 512,
    loopCount: Int = 0
  ): ByteArray {
    require(frames.isNotEmpty()) { "Mindestens 1 Frame für Animated WebP erforderlich." }

    val anyAlpha = frames.any { it.hasAlpha }
    val anmfStream = ByteArrayOutputStream(frames.sumOf { it.subChunks.size + 28 })

    for (frame in frames) {
      val sub = frame.subChunks
      val anmfPayloadSize = 16 + sub.size
      anmfStream.write(ascii4("ANMF"))
      anmfStream.write(leInt32(anmfPayloadSize))

      // 16-byte ANMF frame header
      val w = if (frame.width > 0) frame.width else canvasWidth
      val h = if (frame.height > 0) frame.height else canvasHeight
      anmfStream.write(leInt24(frame.x / 2)) // Frame X / 2
      anmfStream.write(leInt24(frame.y / 2)) // Frame Y / 2
      anmfStream.write(leInt24(w - 1))
      anmfStream.write(leInt24(h - 1))
      anmfStream.write(leInt24(frame.durationMs))
      anmfStream.write(if (frame.keepCanvas) ANMF_FLAGS_NO_BLEND_KEEP else ANMF_FLAGS_NO_BLEND_DISPOSE_BG)

      anmfStream.write(sub)
      if ((anmfPayloadSize and 1) == 1) {
        anmfStream.write(0)
      }
    }

    val anmfBytes = anmfStream.toByteArray()

    // VP8X chunk: 8-byte header + 10-byte payload = 18 bytes
    val vp8xFlags = ANIMATION_FLAG or (if (anyAlpha) ALPHA_FLAG else 0)
    val vp8x = ByteArrayOutputStream(18).apply {
      write(ascii4("VP8X"))
      write(leInt32(10))
      write(leInt32(vp8xFlags))
      write(leInt24(canvasWidth - 1))
      write(leInt24(canvasHeight - 1))
    }.toByteArray()

    // ANIM chunk: 8-byte header + 6-byte payload = 14 bytes
    val anim = ByteArrayOutputStream(14).apply {
      write(ascii4("ANIM"))
      write(leInt32(6))
      // Background color BGRA = transparent [0, 0, 0, 0]
      write(byteArrayOf(0, 0, 0, 0))
      write(leInt16(loopCount))
    }.toByteArray()

    val riffPayloadSize = 4 + vp8x.size + anim.size + anmfBytes.size
    val out = ByteArrayOutputStream(8 + riffPayloadSize)
    out.write(ascii4("RIFF"))
    out.write(leInt32(riffPayloadSize))
    out.write(ascii4("WEBP"))
    out.write(vp8x)
    out.write(anim)
    out.write(anmfBytes)
    return out.toByteArray()
  }

  /**
   * Decodes an Animated WebP byte array into composited ARGB_8888 Bitmaps with frame durations.
   */
  fun decodeAnimatedWebpFrames(bytes: ByteArray): List<DecodedWebpFrame> {
    if (!isWebp(bytes)) return emptyList()
    var canvasW = 512
    var canvasH = 512
    var bgColor = Color.TRANSPARENT

    val rawAnmfList = mutableListOf<ByteArray>()
    var offset = 12
    while (offset + 8 <= bytes.size) {
      val fourCC = String(bytes, offset, 4, Charsets.US_ASCII)
      val chunkSize = readLeInt(bytes, offset + 4)
      if (chunkSize < 0 || offset + 8 + chunkSize > bytes.size) break
      when (fourCC) {
        "VP8X" -> {
          if (chunkSize >= 10) {
            canvasW = readLeInt24(bytes, offset + 12) + 1
            canvasH = readLeInt24(bytes, offset + 15) + 1
          }
        }
        "ANIM" -> {
          if (chunkSize >= 6) {
            val b = bytes[offset + 8].toInt() and 0xFF
            val g = bytes[offset + 9].toInt() and 0xFF
            val r = bytes[offset + 10].toInt() and 0xFF
            val a = bytes[offset + 11].toInt() and 0xFF
            bgColor = Color.argb(a, r, g, b)
          }
        }
        "ANMF" -> {
          if (chunkSize >= 16) {
            rawAnmfList.add(bytes.copyOfRange(offset + 8, offset + 8 + chunkSize))
          }
        }
      }
      offset += 8 + chunkSize + (chunkSize and 1)
    }

    if (rawAnmfList.isEmpty()) return emptyList()

    val compositedCanvasBitmap = Bitmap.createBitmap(canvasW, canvasH, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(compositedCanvasBitmap)
    canvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)

    val clearPaint = Paint().apply {
      xfermode = PorterDuffXfermode(PorterDuff.Mode.CLEAR)
    }
    val srcCopyPaint = Paint().apply {
      xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC)
    }
    val srcOverPaint = Paint(Paint.FILTER_BITMAP_FLAG)

    val decoded = mutableListOf<DecodedWebpFrame>()

    for (anmf in rawAnmfList) {
      val frameX = readLeInt24(anmf, 0) * 2
      val frameY = readLeInt24(anmf, 3) * 2
      val frameW = readLeInt24(anmf, 6) + 1
      val frameH = readLeInt24(anmf, 9) + 1
      val duration = readLeInt24(anmf, 12).let { if (it <= 10) 80 else it }
      val flags = anmf[15].toInt() and 0xFF
      val noBlend = (flags and 0x02) != 0
      val disposeBg = (flags and 0x01) != 0

      val subPayload = anmf.copyOfRange(16, anmf.size)
      val singleWebp = wrapSubChunksAsSingleWebp(subPayload, frameW, frameH)
      val subBmp = BitmapFactory.decodeByteArray(singleWebp, 0, singleWebp.size)
      if (subBmp != null) {
        canvas.drawBitmap(
          subBmp,
          frameX.toFloat(),
          frameY.toFloat(),
          if (noBlend) srcCopyPaint else srcOverPaint
        )
        subBmp.recycle()

        val snapshot = compositedCanvasBitmap.copy(Bitmap.Config.ARGB_8888, false)
        decoded.add(DecodedWebpFrame(snapshot, duration))

        if (disposeBg) {
          if (Color.alpha(bgColor) == 0) {
            canvas.drawRect(
              frameX.toFloat(),
              frameY.toFloat(),
              (frameX + frameW).toFloat(),
              (frameY + frameH).toFloat(),
              clearPaint
            )
          }
        }
      }
    }

    compositedCanvasBitmap.recycle()
    return decoded
  }

  /**
   * Returns a single-frame static WebP of frame 0 of an animated WebP, or null if not animated.
   * For full-canvas first frames this slices the compressed payload without decoding pixels.
   */
  fun extractFirstFrameWebp(bytes: ByteArray): ByteArray? {
    if (!isWebp(bytes)) return null
    var canvasW = 512
    var canvasH = 512
    var firstAnmf: ByteArray? = null
    var offset = 12
    while (offset + 8 <= bytes.size) {
      val fourCC = String(bytes, offset, 4, Charsets.US_ASCII)
      val chunkSize = readLeInt(bytes, offset + 4)
      if (chunkSize < 0 || offset + 8 + chunkSize > bytes.size) break
      when (fourCC) {
        "VP8X" -> {
          if (chunkSize >= 10) {
            canvasW = readLeInt24(bytes, offset + 12) + 1
            canvasH = readLeInt24(bytes, offset + 15) + 1
          }
        }
        "ANMF" -> {
          if (chunkSize >= 16) {
            firstAnmf = bytes.copyOfRange(offset + 8, offset + 8 + chunkSize)
            break
          }
        }
      }
      offset += 8 + chunkSize + (chunkSize and 1)
    }
    val anmf = firstAnmf ?: return null
    val frameX = readLeInt24(anmf, 0) * 2
    val frameY = readLeInt24(anmf, 3) * 2
    val frameW = readLeInt24(anmf, 6) + 1
    val frameH = readLeInt24(anmf, 9) + 1
    val subPayload = anmf.copyOfRange(16, anmf.size)
    val singleWebp = wrapSubChunksAsSingleWebp(subPayload, frameW, frameH)
    if (frameX == 0 && frameY == 0 && frameW == canvasW && frameH == canvasH) {
      return singleWebp
    }
    val subBmp = BitmapFactory.decodeByteArray(singleWebp, 0, singleWebp.size) ?: return null
    val full = Bitmap.createBitmap(canvasW, canvasH, Bitmap.Config.ARGB_8888)
    return try {
      val canvas = Canvas(full)
      canvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)
      canvas.drawBitmap(subBmp, frameX.toFloat(), frameY.toFloat(), Paint(Paint.FILTER_BITMAP_FLAG))
      WebpStickerEngine.compressSingleWebp(full, 82)
    } finally {
      subBmp.recycle()
      full.recycle()
    }
  }

  private fun hasAlphaChunk(subPayload: ByteArray): Boolean {
    var offset = 0
    while (offset + 8 <= subPayload.size) {
      val fourCC = String(subPayload, offset, 4, Charsets.US_ASCII)
      val chunkSize = readLeInt(subPayload, offset + 4)
      if (chunkSize < 0 || offset + 8 + chunkSize > subPayload.size) break
      if (fourCC == "ALPH") return true
      offset += 8 + chunkSize + (chunkSize and 1)
    }
    return false
  }

  private fun wrapSubChunksAsSingleWebp(subPayload: ByteArray, w: Int, h: Int): ByteArray {
    val paddedLen = subPayload.size + (subPayload.size and 1)
    if (!hasAlphaChunk(subPayload)) {
      val riffSize = 4 + paddedLen
      return ByteArrayOutputStream(8 + riffSize).apply {
        write(ascii4("RIFF"))
        write(leInt32(riffSize))
        write(ascii4("WEBP"))
        write(subPayload)
        if ((subPayload.size and 1) == 1) write(0)
      }.toByteArray()
    }
    val vp8x = ByteArrayOutputStream(18).apply {
      write(ascii4("VP8X"))
      write(leInt32(10))
      write(leInt32(ALPHA_FLAG))
      write(leInt24(w - 1))
      write(leInt24(h - 1))
    }.toByteArray()
    val riffSize = 4 + vp8x.size + paddedLen
    return ByteArrayOutputStream(8 + riffSize).apply {
      write(ascii4("RIFF"))
      write(leInt32(riffSize))
      write(ascii4("WEBP"))
      write(vp8x)
      write(subPayload)
      if ((subPayload.size and 1) == 1) write(0)
    }.toByteArray()
  }

  private fun copyExactPaddedChunk(src: ByteArray, chunkOffset: Int, chunkSize: Int): ByteArray {
    val paddedPayload = chunkSize + (chunkSize and 1)
    val out = ByteArray(8 + paddedPayload)
    val available = (src.size - chunkOffset).coerceAtMost(8 + chunkSize)
    System.arraycopy(src, chunkOffset, out, 0, available)
    return out
  }

  private fun ascii4(s: String): ByteArray = s.toByteArray(Charsets.US_ASCII)

  private fun leInt16(v: Int): ByteArray = byteArrayOf(
    (v and 0xFF).toByte(),
    ((v ushr 8) and 0xFF).toByte()
  )

  private fun leInt24(v: Int): ByteArray = byteArrayOf(
    (v and 0xFF).toByte(),
    ((v ushr 8) and 0xFF).toByte(),
    ((v ushr 16) and 0xFF).toByte()
  )

  private fun leInt32(v: Int): ByteArray =
    ByteBuffer.allocate(4).order(ByteOrder.LITTLE_ENDIAN).putInt(v).array()

  private fun readLeInt(b: ByteArray, off: Int): Int =
    (b[off].toInt() and 0xFF) or
      ((b[off + 1].toInt() and 0xFF) shl 8) or
      ((b[off + 2].toInt() and 0xFF) shl 16) or
      ((b[off + 3].toInt() and 0xFF) shl 24)

  private fun readLeInt24(b: ByteArray, off: Int): Int =
    (b[off].toInt() and 0xFF) or
      ((b[off + 1].toInt() and 0xFF) shl 8) or
      ((b[off + 2].toInt() and 0xFF) shl 16)
}
