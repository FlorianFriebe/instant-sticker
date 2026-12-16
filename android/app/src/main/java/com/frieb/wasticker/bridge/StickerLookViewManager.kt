/** Composites the editor picture with the same look as the sticker renderer. */
package com.frieb.wasticker.bridge

import android.graphics.Canvas
import android.graphics.ColorMatrixColorFilter
import android.graphics.Paint
import android.graphics.RectF
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.uimanager.PixelUtil
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp
import com.facebook.react.views.view.ReactViewGroup
import com.facebook.react.views.view.ReactViewManager
import com.frieb.wasticker.render.LookColors
import com.frieb.wasticker.render.LookOp
import com.frieb.wasticker.render.LookVignette

class StickerLookViewManager : ReactViewManager() {
  override fun getName() = "StickerLookView"

  override fun createViewInstance(context: ThemedReactContext): ReactViewGroup = StickerLookView(context)

  @ReactProp(name = "look")
  fun setLook(view: ReactViewGroup, steps: ReadableArray?) {
    val look = (0 until (steps?.size() ?: 0)).mapNotNull { i ->
      val step = steps?.getMap(i) ?: return@mapNotNull null
      LookOp(step.getString("op") ?: return@mapNotNull null, step.getDouble("amount").toFloat())
    }
    (view as StickerLookView).applyLook(look)
  }

  @ReactProp(name = "lookBounds")
  fun setLookBounds(view: ReactViewGroup, bounds: ReadableArray?) {
    val rect = if (bounds?.size() == 4) {
      val dp = FloatArray(4) { PixelUtil.toPixelFromDIP(bounds.getDouble(it)) }
      RectF(dp[0], dp[1], dp[2], dp[3])
    } else {
      null
    }
    (view as StickerLookView).applyBounds(rect)
  }
}

private class StickerLookView(context: ThemedReactContext) : ReactViewGroup(context) {
  private var colors: Paint? = null
  private var bounds: RectF? = null
  private var amount = 0f
  private var shade: Paint? = null

  fun applyLook(look: List<LookOp>) {
    colors = LookColors.matrix(look)?.let { matrix ->
      Paint().apply { colorFilter = ColorMatrixColorFilter(matrix) }
    }
    amount = LookVignette.amount(look)
    refreshShade()
  }

  fun applyBounds(bounds: RectF?) {
    this.bounds = bounds
    refreshShade()
  }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    refreshShade()
  }

  private fun pictureBounds() = bounds ?: RectF(0f, 0f, width.toFloat(), height.toFloat())

  private fun refreshShade() {
    shade = LookVignette.paint(pictureBounds(), amount)
    invalidate()
  }

  override fun dispatchDraw(canvas: Canvas) {
    val filter = colors
    if (filter == null && shade == null) {
      super.dispatchDraw(canvas)
      return
    }
    LookVignette.draw(canvas, pictureBounds(), shade) {
      if (filter == null) {
        super.dispatchDraw(canvas)
      } else {
        val layer = canvas.saveLayer(null, filter)
        super.dispatchDraw(canvas)
        canvas.restoreToCount(layer)
      }
    }
  }
}
