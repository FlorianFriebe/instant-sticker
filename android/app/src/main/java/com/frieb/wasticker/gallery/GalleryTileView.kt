/** Reusable native photo/video/GIF tile cell with RAM-first bitmaps and zero per-cell worklets. */
package com.frieb.wasticker.gallery

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Outline
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewOutlineProvider
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.TextView

/**
 * Lightweight native tile recycled across the entire gallery grid.
 * Never destroys its [ImageView] on recycle; cancels stale loads immediately via [ThumbLoadHandle].
 */
class GalleryTileView(context: Context) : FrameLayout(context) {
  private val dp = context.resources.displayMetrics.density
  private val imageView =
    ImageView(context).apply {
      scaleType = ImageView.ScaleType.CENTER_CROP
      layoutParams = LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
    }

  private val badgeView =
    TextView(context).apply {
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
      typeface = Typeface.DEFAULT_BOLD
      includeFontPadding = false
      setPadding((5 * dp).toInt(), (2 * dp).toInt(), (5 * dp).toInt(), (2 * dp).toInt())
      visibility = GONE
      layoutParams =
        LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT).apply {
          gravity = Gravity.BOTTOM or Gravity.START
          val m = (4 * dp).toInt()
          setMargins(m, m, m, m)
        }
    }

  private val favView =
    TextView(context).apply {
      text = "♥"
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
      gravity = Gravity.CENTER
      includeFontPadding = false
      visibility = GONE
      val sz = (18 * dp).toInt()
      layoutParams =
        LayoutParams(sz, sz).apply {
          gravity = Gravity.TOP or Gravity.START
          val m = (4 * dp).toInt()
          setMargins(m, m, m, m)
        }
    }

  private val selectionBorder =
    View(context).apply {
      visibility = GONE
      layoutParams = LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
    }

  private val pickBadge =
    TextView(context).apply {
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
      typeface = Typeface.DEFAULT_BOLD
      gravity = Gravity.CENTER
      includeFontPadding = false
      visibility = GONE
      val sz = (20 * dp).toInt()
      layoutParams =
        LayoutParams(sz, sz).apply {
          gravity = Gravity.TOP or Gravity.END
          val m = (4 * dp).toInt()
          setMargins(m, m, m, m)
        }
    }

  private var cornerRadiusPx = -1f
  private var appliedSizePx = -1
  private var appliedPalette: GalleryThemePalette? = null
  private var currentId: String? = null
  private var currentBucketPx = 0
  private var currentLoad: ThumbLoadHandle? = null

  init {
    clipToOutline = true
    outlineProvider =
      object : ViewOutlineProvider() {
        override fun getOutline(
          view: View,
          outline: Outline,
        ) {
          outline.setRoundRect(0, 0, view.width, view.height, cornerRadiusPx.coerceAtLeast(0f))
        }
      }
    addView(imageView)
    addView(badgeView)
    addView(favView)
    addView(selectionBorder)
    addView(pickBadge)
  }

  fun applyGeometryAndTheme(
    sizePx: Int,
    radiusPx: Float,
    theme: GalleryThemePalette,
  ) {
    if (appliedSizePx == sizePx && cornerRadiusPx == radiusPx && appliedPalette == theme) return
    val themeOrRadiusChanged = appliedPalette != theme || cornerRadiusPx != radiusPx
    appliedSizePx = sizePx
    appliedPalette = theme
    if (layoutParams == null || layoutParams.width != sizePx || layoutParams.height != sizePx) {
      layoutParams = LayoutParams(sizePx, sizePx)
    }
    if (cornerRadiusPx != radiusPx) {
      cornerRadiusPx = radiusPx
      invalidateOutline()
    }
    if (!themeOrRadiusChanged) return
    setBackgroundColor(theme.thumb)
    badgeView.setTextColor(theme.textPrimary)
    badgeView.background =
      GradientDrawable().apply {
        setColor(theme.glass)
        setStroke((1 * dp).toInt().coerceAtLeast(1), theme.glassBorder)
        cornerRadius = 4f * dp
      }
    favView.setTextColor(theme.mediaBadgeText)
    favView.background =
      GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setColor(theme.mediaBadge)
      }
    pickBadge.setTextColor(theme.accentOn)
    pickBadge.background =
      GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setColor(theme.accent)
      }
    selectionBorder.background =
      GradientDrawable().apply {
        setColor(Color.TRANSPARENT)
        setStroke((3 * dp).toInt().coerceAtLeast(2), theme.accent)
        cornerRadius = radiusPx
      }
  }

  /** Renders as a calm placeholder tile while the initial gallery query runs. */
  fun bindSkeleton() {
    cancelPending()
    currentId = null
    currentBucketPx = 0
    imageView.animate().cancel()
    imageView.setImageDrawable(null)
    imageView.alpha = 0f
    badgeView.visibility = GONE
    favView.visibility = GONE
    selectionBorder.visibility = GONE
    pickBadge.visibility = GONE
    contentDescription = null
  }

  /** Binds a media item with instant RAM cache hit or smooth 140ms native fade on cold decode. */
  fun bindItem(
    item: GalleryItem,
    bucketPx: Int,
    pickedNumber: Int?,
  ) {
    val sameItem = currentId == item.id
    bindSelection(pickedNumber)
    contentDescription =
      when (item.kind) {
        "video" -> "Video, ${GalleryLayoutMath.formatDuration(item.durationMs)}"
        "gif" -> "GIF"
        else -> "Foto"
      }

    if (sameItem && currentBucketPx == bucketPx && imageView.drawable != null && currentLoad == null) {
      updateOverlays(item, visible = true)
      return
    }

    cancelPending()
    currentId = item.id
    imageView.animate().cancel()

    val exactHit = GalleryThumbLoader.getCached(item.id, bucketPx)
    if (exactHit != null) {
      currentBucketPx = bucketPx
      showBitmapImmediate(exactHit, item)
      return
    }

    val anyHit = GalleryThumbLoader.getAnyCached(item.id)
    if (anyHit != null) {
      // Show existing cached resolution immediately (zero flash during zoom), upgrade in background.
      showBitmapImmediate(anyHit, item)
      currentLoad =
        GalleryThumbLoader.load(context, item, bucketPx) { upgraded ->
          currentLoad = null
          if (currentId == item.id && upgraded != null && !upgraded.isRecycled) {
            currentBucketPx = bucketPx
            imageView.setImageBitmap(upgraded)
          }
        }
      return
    }

    // Cold cache miss: clear recycled bitmap immediately so no stale photo ever appears.
    currentBucketPx = 0
    imageView.setImageDrawable(null)
    imageView.alpha = 0f
    updateOverlays(item, visible = false)

    currentLoad =
      GalleryThumbLoader.load(context, item, bucketPx) { decoded ->
        currentLoad = null
        if (currentId != item.id) return@load
        if (decoded != null && !decoded.isRecycled) {
          currentBucketPx = bucketPx
          imageView.setImageBitmap(decoded)
          if (animationsEnabled()) {
            imageView.alpha = 0f
            imageView.animate().alpha(1f).setDuration(FADE_MS).start()
          } else {
            imageView.alpha = 1f
          }
        }
        updateOverlays(item, visible = true)
      }
  }

  /** Updates only the orange selection ring and number without touching the bitmap. */
  fun bindSelection(pickedNumber: Int?) {
    if (pickedNumber != null) {
      selectionBorder.visibility = VISIBLE
      pickBadge.text = pickedNumber.toString()
      pickBadge.visibility = VISIBLE
    } else {
      selectionBorder.visibility = GONE
      pickBadge.visibility = GONE
    }
  }

  /** Subtle press feedback applied only to the single tile currently touched. */
  fun setPressedVisual(pressed: Boolean) {
    if (!animationsEnabled()) return
    val target = if (pressed) 0.94f else 1f
    animate().cancel()
    animate().scaleX(target).scaleY(target).setDuration(if (pressed) 70L else 120L).start()
  }

  fun cancelPending() {
    currentLoad?.cancel()
    currentLoad = null
  }

  private fun showBitmapImmediate(
    bitmap: Bitmap,
    item: GalleryItem,
  ) {
    imageView.setImageBitmap(bitmap)
    imageView.alpha = 1f
    updateOverlays(item, visible = true)
  }

  private fun updateOverlays(
    item: GalleryItem,
    visible: Boolean,
  ) {
    if (!visible) {
      badgeView.visibility = GONE
      favView.visibility = GONE
      return
    }
    favView.visibility = if (item.isFavorite) VISIBLE else GONE
    if (item.kind != "static") {
      badgeView.text = if (item.kind == "gif") "GIF" else GalleryLayoutMath.formatDuration(item.durationMs)
      badgeView.visibility = VISIBLE
    } else {
      badgeView.visibility = GONE
    }
  }

  private fun animationsEnabled(): Boolean {
    val scale =
      runCatching {
        Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f)
      }.getOrDefault(1f)
    return scale > 0f
  }

  companion object {
    private const val FADE_MS = 140L
  }
}
