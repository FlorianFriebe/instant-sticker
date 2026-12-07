package com.frieb.wasticker.render

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.Rect
import android.graphics.RectF
import java.io.File
import kotlin.math.max

/** Pack tray icons (96×96 PNG) and the numbered placeholder stickers a new pack starts with. */
object TrayIcons {

  fun generateTrayIconPng(source512: Bitmap, destFile: File) {
    val tray = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(tray)
    canvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    canvas.drawBitmap(
      source512,
      Rect(0, 0, source512.width, source512.height),
      RectF(4f, 4f, 92f, 92f),
      paint
    )
    destFile.outputStream().use { out ->
      tray.compress(Bitmap.CompressFormat.PNG, 90, out)
    }
    tray.recycle()
  }

  fun generateDefaultTrayIconPng(destFile: File, animated: Boolean) {
    val bmp = drawBadgeBitmap(96, if (animated) "GIF" else "WA")
    destFile.outputStream().use { out ->
      bmp.compress(Bitmap.CompressFormat.PNG, 90, out)
    }
    bmp.recycle()
  }

  /**
   * Stand-in for a sticker a new pack does not have yet (WhatsApp needs 3): a calm, half-transparent
   * sticker shape with a peeled corner, no number. Animated packs get two identical frames.
   */
  fun generatePlaceholderWebp(destFile: File, animated: Boolean) {
    val bmp = drawPlaceholderBitmap(StickerGeometry.STICKER_SIZE)
    try {
      if (!animated) {
        destFile.writeBytes(WebpStickerEngine.compressSingleWebp(bmp, 80))
      } else {
        val frame = WebpAnimMuxer.extractFrameSubChunks(WebpStickerEngine.compressSingleWebp(bmp, 80), 500)
        val muxed = WebpAnimMuxer.muxAnimatedWebp(
          listOf(frame, frame.copy()),
          StickerGeometry.STICKER_SIZE,
          StickerGeometry.STICKER_SIZE,
          0
        )
        destFile.writeBytes(muxed)
      }
    } finally {
      bmp.recycle()
    }
  }

  /** Rounded square in a soft grey with its top-right corner folded over. */
  private fun drawPlaceholderBitmap(size: Int): Bitmap {
    val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bmp)
    val pad = size * 0.2f
    val r = size * 0.12f
    val fold = size * 0.18f
    val right = size - pad
    val body = Path().apply {
      addRoundRect(RectF(pad, pad, right, size - pad), r, r, Path.Direction.CW)
      // Cut the corner that is peeled off.
      op(
        Path().apply {
          moveTo(right - fold, pad - 1f)
          lineTo(right + 1f, pad - 1f)
          lineTo(right + 1f, pad + fold)
          close()
        },
        Path.Op.DIFFERENCE
      )
    }
    canvas.drawPath(body, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(110, 160, 160, 160) })
    val flap = Path().apply {
      moveTo(right - fold, pad)
      lineTo(right, pad + fold)
      lineTo(right - fold, pad + fold)
      close()
    }
    canvas.drawPath(flap, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(150, 210, 210, 210) })
    return bmp
  }

  private fun drawBadgeBitmap(size: Int, label: String): Bitmap {
    val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bmp)
    canvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)

    val pad = size * 0.16f
    val rect = RectF(pad, pad, size - pad, size - pad)
    val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.argb(235, 18, 28, 36)
      style = Paint.Style.FILL
    }
    val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(37, 211, 102)
      style = Paint.Style.STROKE
      strokeWidth = max(2f, size * 0.03f)
    }
    val r = size * 0.14f
    canvas.drawRoundRect(rect, r, r, bgPaint)
    canvas.drawRoundRect(rect, r, r, strokePaint)

    val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(37, 211, 102)
      textSize = size * 0.2f
      textAlign = Paint.Align.CENTER
      isFakeBoldText = true
    }
    val yPos = size / 2f - (textPaint.descent() + textPaint.ascent()) / 2f
    canvas.drawText(label, size / 2f, yPos, textPaint)
    return bmp
  }
}
