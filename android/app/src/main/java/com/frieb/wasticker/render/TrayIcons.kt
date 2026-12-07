package com.frieb.wasticker.render

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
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

  fun generatePlaceholderWebp(destFile: File, index: Int, animated: Boolean) {
    val bmp1 = drawBadgeBitmap(StickerGeometry.STICKER_SIZE, "#$index")
    if (!animated) {
      val bytes = WebpStickerEngine.compressSingleWebp(bmp1, 75)
      destFile.writeBytes(bytes)
      bmp1.recycle()
    } else {
      val bmp2 = drawBadgeBitmap(StickerGeometry.STICKER_SIZE, "#$index •")
      val f1 = WebpAnimMuxer.extractFrameSubChunks(WebpStickerEngine.compressSingleWebp(bmp1, 70), 400)
      val f2 = WebpAnimMuxer.extractFrameSubChunks(WebpStickerEngine.compressSingleWebp(bmp2, 70), 400)
      val muxed = WebpAnimMuxer.muxAnimatedWebp(
        listOf(f1, f2),
        StickerGeometry.STICKER_SIZE,
        StickerGeometry.STICKER_SIZE,
        0
      )
      destFile.writeBytes(muxed)
      bmp1.recycle()
      bmp2.recycle()
    }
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
