package com.frieb.wasticker.render

import kotlin.math.min

/**
 * "Text → Form": a speech bubble or a banner behind a text. Pure geometry (no Android),
 * so the sizes are unit tested; [StickerFrameRenderer] turns it into paths and draws it
 * for the export and the editor preview alike.
 */
object TextShapes {
  const val NONE = "none"
  const val BUBBLE = "bubble"
  const val BANNER = "banner"
  private val ALL = setOf(NONE, BUBBLE, BANNER)

  fun normalize(shape: String?): String = if (shape != null && shape in ALL) shape else NONE

  /** Space between the text and the edge of the shape, relative to the text size. */
  const val PAD_X = 0.55f
  const val PAD_Y = 0.35f

  /** Tail of the bubble: height and width at its base, relative to the text size. */
  const val TAIL_H = 0.6f
  const val TAIL_W = 0.5f

  /** Banner ends: depth of the notch cut into each end, relative to the shape height. */
  const val NOTCH = 0.3f

  /** Axis-aligned body of a shape around a text block centred on ([cx], [cy]). */
  data class Body(
    val left: Float,
    val top: Float,
    val right: Float,
    val bottom: Float,
    val radius: Float,
  ) {
    val height: Float get() = bottom - top
  }

  /** Bubble tail: a triangle under the body, pointing down and slightly left. */
  data class Tail(
    val baseLeft: Float,
    val baseRight: Float,
    val baseY: Float,
    val tipX: Float,
    val tipY: Float,
  )

  /**
   * Body around a text block [textW] × [textH] of text size [size]. A bubble has round
   * ends (radius up to half its height); a banner is straight with notched ends.
   */
  fun body(
    shape: String,
    cx: Float,
    cy: Float,
    textW: Float,
    textH: Float,
    size: Float,
  ): Body {
    val padX = size * PAD_X
    val padY = size * PAD_Y
    val halfW = textW / 2f + padX
    val halfH = textH / 2f + padY
    val radius = if (shape == BUBBLE) min(halfH, size * 0.9f) else 0f
    return Body(cx - halfW, cy - halfH, cx + halfW, cy + halfH, radius)
  }

  /** Tail of a bubble with [body], for text size [size]: starts a quarter in from the left. */
  fun tail(
    body: Body,
    size: Float,
  ): Tail {
    val width = body.right - body.left
    val baseLeft = body.left + width * 0.22f
    val baseRight = baseLeft + size * TAIL_W
    // Base a little inside the body so the joint has no seam.
    val baseY = body.bottom - 1f
    return Tail(baseLeft, baseRight, baseY, baseLeft - size * 0.15f, body.bottom + size * TAIL_H)
  }

  /** Depth of each banner end's notch for a [body]. */
  fun notch(body: Body): Float = body.height * NOTCH

  /**
   * How far a shape reaches past a text block of height [textH] on any side, for the
   * margin of the preview bitmap.
   */
  fun reach(
    shape: String,
    size: Float,
    textH: Float,
  ): Float =
    when (shape) {
      BUBBLE -> size * (PAD_X + TAIL_H)
      BANNER -> size * PAD_X + (textH + 2f * size * PAD_Y) * NOTCH
      else -> 0f
    }
}
