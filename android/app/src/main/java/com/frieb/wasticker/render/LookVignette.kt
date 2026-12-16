/** Draws crop-relative edge darkening while preserving the original image alpha. */
package com.frieb.wasticker.render

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import kotlin.math.roundToInt

internal object LookVignette {
  fun amount(look: List<LookOp>): Float =
    look.lastOrNull { it.op == "vignette" }?.amount?.coerceIn(0f, 1f) ?: 0f

  fun paint(bounds: RectF, amount: Float): Paint? {
    if (amount <= 0f || bounds.isEmpty) return null
    val shade = RadialGradient(
      0f,
      0f,
      1f,
      intArrayOf(Color.TRANSPARENT, Color.TRANSPARENT, Color.argb((amount * 190).roundToInt(), 0, 0, 0)),
      floatArrayOf(0f, 0.35f, 1f),
      Shader.TileMode.CLAMP
    )
    shade.setLocalMatrix(
      Matrix().apply {
        setScale(bounds.width() / 2f, bounds.height() / 2f)
        postTranslate(bounds.centerX(), bounds.centerY())
      }
    )
    return Paint(Paint.ANTI_ALIAS_FLAG).apply {
      shader = shade
      xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC_ATOP)
    }
  }

  fun draw(canvas: Canvas, bounds: RectF, paint: Paint?, picture: () -> Unit) {
    if (paint == null) {
      picture()
      return
    }
    val layer = canvas.saveLayer(null, null)
    picture()
    canvas.drawRect(bounds, paint)
    canvas.restoreToCount(layer)
  }
}
