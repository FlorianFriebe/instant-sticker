/** Renders a corner-repair sample using the same pixels as sticker export and supplies image colours. */
package com.frieb.wasticker.render

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.net.Uri
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import com.frieb.wasticker.media.StillFrame
import java.io.File
import kotlin.math.roundToInt

internal object CornerFillPreview {
  fun render(
    context: Context,
    uri: Uri,
    kind: String,
    atMs: Long,
    crop: FloatArray,
    fill: CornerFill.Options
  ): WritableMap? {
    val source = StillFrame.read(context, uri, kind, atMs) ?: return null
    val dir = File(context.cacheDir, "corner_fill_previews").apply { mkdirs() }
    try {
      val layout = StickerGeometry.computeLayout(
        source.width, source.height, crop[0], crop[1], crop[2], crop[3], 0f, "none", 0
      )
      val src = Rect(layout.srcLeft, layout.srcTop, layout.srcRight, layout.srcBottom)
      val bitmap = Bitmap.createBitmap(
        layout.dstWidth.roundToInt(),
        layout.dstHeight.roundToInt(),
        Bitmap.Config.ARGB_8888
      )
      val picture = try {
        CornerFill.draw(
          Canvas(bitmap),
          source,
          src,
          RectF(0f, 0f, bitmap.width.toFloat(), bitmap.height.toFloat()),
          Paint(Paint.FILTER_BITMAP_FLAG),
          fill
        )
        write(dir, bitmap)
      } finally {
        bitmap.recycle()
      }
      val still = if (kind == "static") null else write(dir, source)
      val colors = Arguments.createArray()
      listOf(0.2f to 0.1f, 0.8f to 0.1f, 0.5f to 0.8f).map { (x, y) ->
        val px = source.getPixel(
          src.left + ((src.width() - 1) * x).roundToInt(),
          src.top + ((src.height() - 1) * y).roundToInt()
        )
        "#%06X".format(px and 0xffffff)
      }.distinct().forEach { colors.pushString(it) }
      dir.listFiles()?.sortedByDescending { it.lastModified() }?.drop(12)?.forEach { it.delete() }
      return Arguments.createMap().apply {
        putString("uri", Uri.fromFile(picture).toString())
        putString("sourceUri", still?.let { Uri.fromFile(it).toString() })
        putArray("colors", colors)
      }
    } finally {
      source.recycle()
    }
  }

  private fun write(dir: File, bitmap: Bitmap): File = File.createTempFile("corner_", ".png", dir).apply {
    outputStream().use { check(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)) }
  }
}
