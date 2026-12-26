/** Native right-edge fast-scroll month scrubber for GalleryGridView (zero JS scroll events). */
package com.frieb.wasticker.gallery

import android.content.Context
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.widget.FrameLayout
import android.widget.TextView
import kotlin.math.abs

/**
 * Slim handle on the right edge that follows scroll position natively and lets the user drag
 * across the entire gallery while displaying the German month/year pill.
 */
class GalleryMonthScrubberView(
  context: Context,
  private val onScrubFraction: (Float) -> String,
  private val onScrubStateChange: ((Boolean) -> Unit)? = null,
) : FrameLayout(context) {
  private val dp = context.resources.displayMetrics.density
  private val thumbWidth = (24 * dp).toInt()
  private val thumbHeight = (44 * dp).toInt()
  private val hitWidth = (44 * dp).toInt()

  private val pillBar =
    View(context).apply {
      val w = (4 * dp).toInt()
      val h = (26 * dp).toInt()
      layoutParams = LayoutParams(w, h, Gravity.CENTER)
    }

  private val thumbContainer =
    FrameLayout(context).apply {
      layoutParams = LayoutParams(thumbWidth, thumbHeight, Gravity.TOP or Gravity.END)
      addView(pillBar)
    }

  private val labelView =
    TextView(context).apply {
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
      typeface = Typeface.DEFAULT_BOLD
      setPadding((12 * dp).toInt(), (6 * dp).toInt(), (12 * dp).toInt(), (6 * dp).toInt())
      visibility = GONE
      layoutParams =
        LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT, Gravity.TOP or Gravity.END).apply {
          marginEnd = (36 * dp).toInt()
        }
    }

  private var dragging = false
  private var bottomInsetPx = 0
  private var topInsetPx = 0
  private var fraction = 0f
  private var enabledForList = false
  private var grabOffsetY = 0f
  private var lastLabel = ""

  private val hideRunnable =
    Runnable {
      if (!dragging) {
        animate().alpha(0f).setDuration(240L).start()
      }
    }

  init {
    alpha = 0f
    addView(labelView)
    addView(thumbContainer)
    applyTheme(GalleryThemePalette())
  }

  fun applyTheme(palette: GalleryThemePalette) {
    thumbContainer.background =
      GradientDrawable().apply {
        setColor(palette.card)
        setStroke((1 * dp).toInt(), palette.glassBorder)
        cornerRadius = 12f * dp
      }
    pillBar.background =
      GradientDrawable().apply {
        setColor(palette.textPrimary)
        alpha = 140
        cornerRadius = 2f * dp
      }
    labelView.setTextColor(palette.mediaBadgeText)
    labelView.background =
      GradientDrawable().apply {
        setColor(palette.mediaBadge)
        cornerRadius = 14f * dp
      }
  }

  fun setBottomInsetPx(px: Int) {
    bottomInsetPx = px
    positionViews()
  }

  fun setTopInsetPx(px: Int) {
    topInsetPx = px
    positionViews()
  }

  fun updateScroll(
    scrollFraction: Float,
    visibleForList: Boolean,
  ) {
    enabledForList = visibleForList
    if (!visibleForList) {
      removeCallbacks(hideRunnable)
      animate().cancel()
      alpha = 0f
      labelView.visibility = GONE
      return
    }
    if (!dragging) {
      fraction = scrollFraction.coerceIn(0f, 1f)
      positionViews()
      revealTemporarily()
    }
  }

  fun isDragging(): Boolean = dragging

  override fun onTouchEvent(event: MotionEvent): Boolean {
    if (!enabledForList || height <= thumbHeight) return false
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        if (event.x < width - hitWidth || alpha < 0.05f) return false
        dragging = true
        parent?.requestDisallowInterceptTouchEvent(true)
        removeCallbacks(hideRunnable)
        animate().cancel()
        alpha = 1f
        val thumbCenterY = trackTop() + (trackBottom() - trackTop()).coerceAtLeast(1f) * fraction + thumbHeight / 2f
        grabOffsetY = if (abs(event.y - thumbCenterY) <= thumbHeight) event.y - thumbCenterY else 0f
        onScrubStateChange?.invoke(true)
        applyDragY(event.y)
        return true
      }
      MotionEvent.ACTION_MOVE -> {
        if (!dragging) return false
        applyDragY(event.y)
        return true
      }
      MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
        if (!dragging) return false
        dragging = false
        grabOffsetY = 0f
        lastLabel = ""
        parent?.requestDisallowInterceptTouchEvent(false)
        if (labelView.visibility != GONE) {
          labelView.visibility = GONE
        }
        onScrubStateChange?.invoke(false)
        scheduleHide()
        return true
      }
    }
    return false
  }

  override fun onSizeChanged(
    w: Int,
    h: Int,
    oldw: Int,
    oldh: Int,
  ) {
    super.onSizeChanged(w, h, oldw, oldh)
    positionViews()
  }

  private fun trackTop(): Float = topInsetPx + 8f * dp

  private fun trackBottom(): Float = (height - bottomInsetPx - thumbHeight - 8 * dp).coerceAtLeast(trackTop() + 1f)

  private fun positionViews() {
    val top = trackTop()
    val range = (trackBottom() - top).coerceAtLeast(1f)
    val y = top + range * fraction
    thumbContainer.translationY = y
    thumbContainer.translationX = -(6f * dp)
    val labelHeight = if (labelView.height > 0) labelView.height else (28 * dp).toInt()
    labelView.translationY = y + (thumbHeight - labelHeight) / 2f
  }

  private fun applyDragY(touchY: Float) {
    val top = trackTop()
    val range = (trackBottom() - top).coerceAtLeast(1f)
    fraction = ((touchY - grabOffsetY - thumbHeight / 2f - top) / range).coerceIn(0f, 1f)
    positionViews()
    val label = onScrubFraction(fraction)
    if (label.isNotEmpty()) {
      if (label != lastLabel) {
        lastLabel = label
        labelView.text = label
      }
      if (labelView.visibility != VISIBLE) {
        labelView.visibility = VISIBLE
      }
    } else if (labelView.visibility != GONE) {
      lastLabel = ""
      labelView.visibility = GONE
    }
  }

  private fun revealTemporarily() {
    animate().cancel()
    alpha = 1f
    scheduleHide()
  }

  private fun scheduleHide() {
    removeCallbacks(hideRunnable)
    postDelayed(hideRunnable, 1200L)
  }
}
