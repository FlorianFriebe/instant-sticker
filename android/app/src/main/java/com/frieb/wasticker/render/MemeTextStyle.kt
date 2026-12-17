package com.frieb.wasticker.render

import android.graphics.Bitmap
import kotlin.math.max

/**
 * Look of the meme text, independent of Android so it can be unit tested.
 * Colours are ARGB ints. [outlinePx] is the visible outline thickness in px on the 512 px sticker
 * (0 = no outline); see [strokeWidth].
 */
data class MemeTextStyle(
  val font: String = FONT_MEME,
  val color: Int = WHITE,
  val outlineColor: Int = BLACK,
  val outlinePx: Float = DEFAULT_OUTLINE_PX,
  val bold: Boolean = true,
  val italic: Boolean = false,
  val underline: Boolean = false,
  val strike: Boolean = false,
  val caps: Boolean = true,
  /** "Text → Effekt", see [TextAnimation]. */
  val anim: String = TextAnimation.NONE,
  /** "Text → Form": speech bubble or banner behind the text, see [TextShapes]. */
  val shape: String = TextShapes.NONE,
  /** Fill of [shape] (ARGB). */
  val shapeColor: Int = WHITE
) {
  fun displayText(raw: String): String = if (caps) raw.uppercase() else raw

  /**
   * Stroke width in px for text of [textSize] in an image of [rectW]×[rectH] px. The stroke is
   * centred on the glyph edge, so it is twice the visible outline, scaled from the 512 px sticker
   * to the image's longer side; at least 1.5 px, at most half the text size so letters stay readable.
   */
  fun strokeWidth(textSize: Float, rectW: Float, rectH: Float): Float {
    if (outlinePx <= 0f) return 0f
    val scale = max(rectW, rectH) / STICKER_PX
    return (2f * outlinePx * scale).coerceIn(1.5f, max(1.5f, textSize * 0.5f))
  }

  companion object {
    const val FONT_MEME = "meme"
    const val FONT_CLEAN = "klar"
    const val FONT_SERIF = "serif"
    const val FONT_HAND = "hand"
    const val FONT_ROUND = "rund"
    val FONTS = setOf(FONT_MEME, FONT_CLEAN, FONT_SERIF, FONT_HAND, FONT_ROUND)

    const val WHITE = 0xFFFFFFFF.toInt()
    const val BLACK = 0xFF000000.toInt()

    /** Outline of the classic meme look; the editor's "Kontur" ruler starts here. */
    const val DEFAULT_OUTLINE_PX = 4f

    /** Editor ruler goes to 12 px; anything above is clamped. */
    const val MAX_OUTLINE_PX = 24f

    /** Outline thickness is given for a sticker this wide. */
    const val STICKER_PX = 512f

    fun normalizeFont(font: String?): String = if (font != null && font in FONTS) font else FONT_MEME

    /** Outline px from the UI; missing or invalid values give the default. */
    fun normalizeOutlinePx(px: Float?): Float =
      if (px == null || px.isNaN()) DEFAULT_OUTLINE_PX else px.coerceIn(0f, MAX_OUTLINE_PX)
  }
}

/**
 * Free box of one meme text: centre ([x], [y]) and size ([w], [h]) as fractions of the sticker
 * image (0..1). The text is wrapped at the box width and sized to fill the box.
 */
data class MemeTextBox(val x: Float, val y: Float, val w: Float, val h: Float) {
  fun clamped(): MemeTextBox = MemeTextBox(
    x = x.coerceIn(0f, 1f),
    y = y.coerceIn(0f, 1f),
    w = w.coerceIn(MIN_SIZE, MAX_SIZE),
    h = h.coerceIn(MIN_SIZE, MAX_SIZE)
  )

  companion object {
    const val MIN_SIZE = 0.06f

    /** Boxes may be larger than the sticker; whatever lies outside is cut off. */
    const val MAX_SIZE = 3f

    /** Line height relative to the text size; the preview uses the same factor. */
    const val LINE_HEIGHT = 1.12f

    /**
     * Baseline of the first line so that a block of [lineCount] lines is vertically centred on
     * [centerY]. Uses 0.8 × text size as the cap height above the baseline.
     */
    fun firstBaseline(centerY: Float, lineCount: Int, textSize: Float, lineHeight: Float): Float {
      val blockHeight = lineHeight * (lineCount.coerceAtLeast(1) - 1) + textSize
      return centerY - blockHeight / 2f + textSize * 0.8f
    }
  }
}

/**
 * One text on the sticker with its own look and box. [text] may contain line breaks.
 * With [stretch] the text is distorted: it is laid out (wrapped and sized) in a box of the frozen
 * size [stretch] and then scaled to [box], so width and height can be pulled apart.
 * The whole text is then turned by [rotation]. With [imageUri] the layer is a picture instead
 * of text ([image] once decoded, see [ImageLayers]), fitted into [box].
 */
data class MemeTextItem(
  val text: String,
  val style: MemeTextStyle,
  val box: MemeTextBox,
  val stretch: TextStretch? = null,
  /** Clockwise rotation in degrees around the box centre. */
  val rotation: Float = 0f,
  val imageUri: String? = null,
  val image: Bitmap? = null,
  /** "Schere": cut off at the picture's edge (with its rounding) instead of reaching past it. */
  val clip: Boolean = false,
  /** "Deckkraft" of the element menu: 0.1 … 1, the whole layer at once. */
  val opacity: Float = 1f,
  val flipX: Boolean = false,
  val flipY: Boolean = false,
  /** A drawn line as a layer (#307), drawn instead of [text]; see [PaintStrokes.drawLineLayer]. */
  val line: LineShape? = null
) {
  /** Width and height the text is laid out in (fractions of the image). */
  fun layoutSize(): TextStretch {
    val b = box.clamped()
    val s = stretch ?: return TextStretch(b.w, b.h)
    return TextStretch(
      s.w.coerceIn(MemeTextBox.MIN_SIZE, MemeTextBox.MAX_SIZE),
      s.h.coerceIn(MemeTextBox.MIN_SIZE, MemeTextBox.MAX_SIZE)
    )
  }

  /** Horizontal and vertical scale from the layout box to the shown box (1, 1 when not distorted). */
  fun stretchScale(): TextStretch {
    val b = box.clamped()
    val l = layoutSize()
    return TextStretch(b.w / l.w, b.h / l.h)
  }
}

/** A width and height as fractions of the image (or a pair of scale factors). */
data class TextStretch(val w: Float, val h: Float)

/** Parses "#RRGGBB" or "#AARRGGBB" into an ARGB int; anything else returns [fallback]. */
object StickerColors {
  fun parseHex(value: String?, fallback: Int): Int {
    if (value == null) return fallback
    val hex = value.trim().removePrefix("#")
    if (hex.length != 6 && hex.length != 8) return fallback
    if (!hex.all { it.isDigit() || it.lowercaseChar() in 'a'..'f' }) return fallback
    val parsed = hex.toLong(16)
    return if (hex.length == 6) (0xFF000000L or parsed).toInt() else parsed.toInt()
  }
}
