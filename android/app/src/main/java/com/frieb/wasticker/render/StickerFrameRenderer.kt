package com.frieb.wasticker.render

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.Rect
import android.graphics.RectF
import com.frieb.wasticker.media.CutoutGeometry
import kotlin.math.max
import kotlin.math.roundToInt

/** Draws one 512×512 sticker frame: crop, corners, frame or cut-out outline, and meme texts. */
object StickerFrameRenderer {

  /**
   * Renders one cropped source frame onto a transparent 512x512 ARGB_8888 canvas,
   * preserving non-square aspect ratio, applying rounded corners & optional border.
   * [progress] (0..1) is the moment in the loop, for moving texts.
   */
  fun renderCroppedStickerFrame(source: Bitmap, spec: WebpStickerEngine.CropStyleSpec, progress: Float = 0f): Bitmap {
    val outlineRadius =
      if (spec.cutout && spec.subjectOutline) CutoutGeometry.outlineRadius(spec.borderWidthPx) else 0f
    val layout = if (spec.cutout) {
      // Reserve the outline's room the same way a frame border would.
      StickerGeometry.computeLayout(
        srcWidth = source.width,
        srcHeight = source.height,
        cropX = spec.cropX,
        cropY = spec.cropY,
        cropWidth = spec.cropWidth,
        cropHeight = spec.cropHeight,
        cornerRadiusRatio = 0f,
        borderStyle = if (outlineRadius > 0f) "outline" else "none",
        borderWidthPx = (outlineRadius * 2f).roundToInt(),
        extraMargin = spec.borderGapPx + if (spec.borderKind == "scribble") outlineRadius / 2f else 0f
      ).copy(cornerRadius = 0f, hasBorder = false)
    } else {
      StickerGeometry.computeLayout(
        srcWidth = source.width,
        srcHeight = source.height,
        cropX = spec.cropX,
        cropY = spec.cropY,
        cropWidth = spec.cropWidth,
        cropHeight = spec.cropHeight,
        cornerRadiusRatio = spec.cornerRadiusRatio,
        borderStyle = spec.borderStyle,
        borderWidthPx = spec.borderWidthPx,
        extraMargin = if (spec.borderGapPx > 0f ||
          spec.borderKind != "smooth"
        ) {
          spec.borderGapPx + spec.borderWidthPx / 2f
        } else {
          0f
        }
      )
    }
    val dstRect = RectF(
      layout.dstLeft,
      layout.dstTop,
      layout.dstLeft + layout.dstWidth,
      layout.dstTop + layout.dstHeight
    )
    val radius = layout.cornerRadius
    val cornerRadii = if (!spec.cutout) {
      spec.cornerRadii?.takeIf { it.size == 4 }?.map {
        it.coerceIn(0f, 0.5f) * minOf(dstRect.width(), dstRect.height())
      }
    } else {
      null
    }
    val hasBorder = layout.hasBorder
    val strokeW = layout.borderStrokeWidth

    val out = Bitmap.createBitmap(StickerGeometry.STICKER_SIZE, StickerGeometry.STICKER_SIZE, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(out)
    canvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)

    val imgPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    LookColors.matrix(spec.look)?.let { imgPaint.colorFilter = ColorMatrixColorFilter(ColorMatrix(it)) }
    val srcRect = Rect(layout.srcLeft, layout.srcTop, layout.srcRight, layout.srcBottom)

    if (spec.cutout && spec.cutoutBackground != null) {
      canvas.drawRect(dstRect, Paint().apply { color = spec.cutoutBackground })
    }

    if (outlineRadius > 0f) {
      val save = canvas.save()
      // "Schnitt": where the subject touches the picture's edge, the outline stops there.
      if (spec.cutoutClip) {
        val r = StickerGeometry.pictureRect(
          source.width,
          source.height,
          floatArrayOf(
            srcRect.left.toFloat(),
            srcRect.top.toFloat(),
            srcRect.right.toFloat(),
            srcRect.bottom.toFloat()
          ),
          floatArrayOf(dstRect.left, dstRect.top, dstRect.right, dstRect.bottom)
        )
        canvas.clipRect(r[0], r[1], r[2], r[3])
      }
      drawSubjectOutline(
        canvas,
        source,
        srcRect,
        dstRect,
        outlineRadius,
        stickerBorderColor(spec),
        spec.borderKind,
        spec.borderGapPx
      )
      canvas.restoreToCount(save)
    }

    val clipSave = canvas.save()
    if (cornerRadii?.any { it > 0.5f } ?: (radius > 0.5f)) {
      canvas.clipPath(roundedPicturePath(dstRect, radius, cornerRadii))
    }
    LookVignette.draw(canvas, dstRect, LookVignette.paint(dstRect, LookVignette.amount(spec.look))) {
      CornerFill.draw(
        canvas,
        source,
        srcRect,
        dstRect,
        imgPaint,
        if (spec.cutout) CornerFill.Options() else spec.cornerFill
      )
    }
    PaintStrokes.draw(canvas, spec.strokes, source.width, source.height, srcRect, dstRect)
    canvas.restoreToCount(clipSave)

    if (hasBorder) {
      FrameBorder.draw(
        canvas,
        dstRect,
        radius,
        strokeW,
        stickerBorderColor(spec),
        spec.borderKind,
        spec.borderGapPx,
        cornerRadii
      )
    }

    // Meme texts and pictures, each in its own box with its own look.
    drawLayers(canvas, dstRect, spec.texts, progress, radius, cornerRadii)

    return out
  }

  /**
   * Texts and picture layers over the sticker area [rect], at loop position [progress]. Layers
   * with `clip` are cut off at [rect] with its rounding [radius]; the others may reach past it.
   * A layer with less than full opacity is drawn into its own see-through layer, so text,
   * outline and shadow fade together.
   */
  internal fun drawLayers(
    canvas: Canvas,
    rect: RectF,
    texts: List<MemeTextItem>,
    progress: Float,
    radius: Float = 0f,
    cornerRadii: List<Float>? = null
  ) {
    for (item in texts) {
      val save = if (item.opacity < 1f) {
        canvas.saveLayerAlpha(null, (item.opacity * 255f).roundToInt().coerceIn(0, 255))
      } else {
        canvas.save()
      }
      if (item.clip) {
        if (cornerRadii?.any { it > 0.5f } ?: (radius > 0.5f)) {
          canvas.clipPath(roundedPicturePath(rect, radius, cornerRadii))
        } else {
          canvas.clipRect(rect)
        }
      }
      drawMemeText(canvas, rect, item, TextAnimation.effect(item.style.anim, progress))
      canvas.restoreToCount(save)
    }
  }

  /**
   * Draws a smooth outline of [radius] px around the visible pixels of [source] (as drawn
   * into [dst]): a distance field instead of stamped copies, so the edge is round and clean.
   */
  private fun drawSubjectOutline(
    canvas: Canvas,
    source: Bitmap,
    src: Rect,
    dst: RectF,
    radius: Float,
    color: Int,
    kind: String,
    gap: Float
  ) {
    val size = StickerGeometry.STICKER_SIZE
    val mask = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    Canvas(mask).drawBitmap(source, src, dst, Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG))
    val px = IntArray(size * size)
    mask.getPixels(px, 0, size, 0, 0, size, size)
    if (kind != "smooth" || gap > 0f) {
      val coverage = OutlineField.coverage(px, size, size, gap + radius / 2f)
      FrameBorder.drawPath(canvas, MaskBoundary.path(coverage, size, size), radius, color, kind)
      mask.recycle()
      return
    }
    val alpha = OutlineField.alphaBytes(OutlineField.coverage(px, size, size, radius), Color.alpha(color))
    val rgb = color and 0xFFFFFF
    for (i in px.indices) px[i] = (alpha[i] shl 24) or rgb
    mask.setPixels(px, 0, size, 0, 0, size, size)
    canvas.drawBitmap(mask, 0f, 0f, null)
    mask.recycle()
  }

  private fun stickerBorderColor(spec: WebpStickerEngine.CropStyleSpec): Int = when (spec.borderStyle) {
    "black" -> Color.rgb(18, 18, 18)
    "custom" -> spec.borderColor
    else -> Color.WHITE
  }

  private fun memePaint(style: MemeTextStyle, size: Float): Paint =
    Paint(Paint.ANTI_ALIAS_FLAG).apply {
      textSize = size
      textAlign = Paint.Align.CENTER
      typeface = StickerFonts.typeface(style)
      // The bundled fonts have no bold file, and Typeface.BOLD on them does not embolden.
      isFakeBoldText = style.bold
      isUnderlineText = style.underline
      isStrikeThruText = style.strike
    }

  /**
   * Size and lines of [item] in a sticker image of [rectW]×[rectH] px: wrapped at the box width
   * and as large as the box allows. The editor preview asks for the same layout.
   */
  fun layoutMemeText(item: MemeTextItem, rectW: Float, rectH: Float): StickerGeometry.TextFit {
    val text = item.style.displayText(item.text.trim())
    val layout = item.layoutSize()
    val paint = memePaint(item.style, 100f)
    return StickerGeometry.fitText(text, rectW * layout.w, rectH * layout.h) { line, size ->
      paint.textSize = size
      paint.measureText(line) + item.style.strokeWidth(size, rectW, rectH)
    }
  }

  /** A picture layer ("Text → Sticker" with a photo or own sticker), fitted into its box. */
  private fun drawImageLayer(
    canvas: Canvas,
    rect: RectF,
    item: MemeTextItem,
    image: Bitmap,
    effect: TextAnimation.Effect
  ) {
    if (effect.alpha <= 0f) return
    val box = item.box.clamped()
    val centerX = rect.left + rect.width() * box.x
    val centerY = rect.top + rect.height() * box.y
    val (w, h) = ImageLayers.fitSize(rect.width() * box.w, rect.height() * box.h, image.width, image.height)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply {
      alpha = (effect.alpha * 255f).roundToInt()
    }
    val layer = canvas.save()
    canvas.rotate(item.rotation + effect.rotation, centerX, centerY)
    canvas.scale(
      if (item.flipX) -effect.scale else effect.scale,
      if (item.flipY) -effect.scale else effect.scale,
      centerX,
      centerY
    )
    canvas.drawBitmap(image, null, RectF(centerX - w / 2, centerY - h / 2, centerX + w / 2, centerY + h / 2), paint)
    canvas.restoreToCount(layer)
  }

  private fun drawMemeText(canvas: Canvas, rect: RectF, item: MemeTextItem, effect: TextAnimation.Effect) {
    item.image?.let {
      drawImageLayer(canvas, rect, item, it, effect)
      return
    }
    item.line?.let {
      PaintStrokes.drawLineLayer(canvas, rect, item, it, effect.scale, effect.rotation, effect.alpha)
      return
    }
    if (item.text.isBlank() || effect.alpha <= 0f) return
    val box = item.box.clamped()
    val full = layoutMemeText(item, rect.width(), rect.height())
    val fit = full.copy(lines = TextAnimation.visibleLines(full.lines, effect.words))
    val centerX = rect.left + rect.width() * box.x
    val centerY = rect.top + rect.height() * box.y
    val scale = item.stretchScale()
    val layer = if (effect.alpha < 1f) {
      canvas.saveLayerAlpha(null, (effect.alpha * 255f).roundToInt())
    } else {
      canvas.save()
    }
    canvas.rotate(item.rotation + effect.rotation, centerX, centerY)
    val sx = scale.w * effect.scale * if (item.flipX) -1 else 1
    val sy = scale.h * effect.scale * if (item.flipY) -1 else 1
    canvas.scale(sx, sy, centerX, centerY)
    drawMemeLines(canvas, item.style, fit, centerX, centerY, rect.width(), rect.height())
    canvas.restoreToCount(layer)
  }

  /** Draws laid-out meme text lines centred on ([centerX], [centerY]). */
  private fun drawMemeLines(
    canvas: Canvas,
    style: MemeTextStyle,
    fit: StickerGeometry.TextFit,
    centerX: Float,
    centerY: Float,
    rectW: Float,
    rectH: Float
  ) {
    val size = fit.size
    val fillPaint = memePaint(style, size).apply { color = style.color }
    val stroke = style.strokeWidth(size, rectW, rectH)
    val strokePaint = if (stroke > 0f) {
      memePaint(style, size).apply {
        color = style.outlineColor
        this.style = Paint.Style.STROKE
        strokeWidth = stroke
        strokeJoin = Paint.Join.ROUND
      }
    } else {
      null
    }

    val lineHeight = size * MemeTextBox.LINE_HEIGHT
    if (style.shape != TextShapes.NONE && fit.lines.isNotEmpty()) {
      val textW = fit.lines.maxOf { fillPaint.measureText(it) }
      val textH = lineHeight * (fit.lines.size - 1) + size
      drawTextShape(
        canvas,
        style,
        TextShapes.body(style.shape, centerX, centerY, textW, textH, size),
        size,
        rectW,
        rectH
      )
    }
    var y = MemeTextBox.firstBaseline(
      centerY = centerY,
      lineCount = fit.lines.size,
      textSize = size,
      lineHeight = lineHeight
    )
    for (line in fit.lines) {
      strokePaint?.let { canvas.drawText(line, centerX, y, it) }
      canvas.drawText(line, centerX, y, fillPaint)
      y += lineHeight
    }
  }

  /** Speech bubble (with tail and a thin border) or notched banner behind a text. */
  private fun drawTextShape(
    canvas: Canvas,
    style: MemeTextStyle,
    body: TextShapes.Body,
    size: Float,
    rectW: Float,
    rectH: Float
  ) {
    val path = Path()
    if (style.shape == TextShapes.BUBBLE) {
      path.addRoundRect(
        RectF(body.left, body.top, body.right, body.bottom),
        body.radius,
        body.radius,
        Path.Direction.CW
      )
      val t = TextShapes.tail(body, size)
      val tail = Path().apply {
        moveTo(t.baseLeft, t.baseY)
        lineTo(t.baseRight, t.baseY)
        lineTo(t.tipX, t.tipY)
        close()
      }
      path.op(tail, Path.Op.UNION)
    } else {
      val d = TextShapes.notch(body)
      val cy = (body.top + body.bottom) / 2f
      path.moveTo(body.left - d, body.top)
      path.lineTo(body.right + d, body.top)
      path.lineTo(body.right, cy)
      path.lineTo(body.right + d, body.bottom)
      path.lineTo(body.left - d, body.bottom)
      path.lineTo(body.left, cy)
      path.close()
    }
    canvas.drawPath(path, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = style.shapeColor })
    if (style.shape == TextShapes.BUBBLE) {
      val scale = max(rectW, rectH) / MemeTextStyle.STICKER_PX
      val border = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = style.outlineColor
        this.style = Paint.Style.STROKE
        strokeWidth = max(1.5f, BUBBLE_BORDER_PX * scale)
        strokeJoin = Paint.Join.ROUND
      }
      canvas.drawPath(path, border)
    }
  }

  /** Border of a speech bubble in px on the 512 px sticker. */
  private const val BUBBLE_BORDER_PX = 3f

  /** Meme text drawn on its own: [bitmap] is the box plus [pad] px on every side. */
  class MemeTextImage(val bitmap: Bitmap, val fit: StickerGeometry.TextFit, val pad: Float)

  /**
   * Renders [item] exactly as the export does, for the editor preview, in a sticker image of
   * [rectW]×[rectH] px. The padding leaves room for outlines and words wider than the box.
   */
  fun renderMemeTextImage(item: MemeTextItem, rectW: Float, rectH: Float): MemeTextImage {
    val box = item.box.clamped()
    val boxW = rectW * box.w
    val boxH = rectH * box.h
    val fit = layoutMemeText(item, rectW, rectH)
    val scale = item.stretchScale()
    var pad = max(fit.size * max(scale.w, scale.h), 0.25f * max(boxW, boxH))
    // Bubble tail and banner ends reach past the text.
    pad = max(pad, TextShapes.reach(item.style.shape, fit.size, boxH) * max(scale.w, scale.h))
    // Large boxes: keep the bitmap within 4096 px by shrinking the margin, not the text.
    pad = pad.coerceAtMost(max(0f, (4096f - max(boxW, boxH)) / 2f))
    val w = (boxW + 2f * pad).roundToInt().coerceIn(1, 4096)
    val h = (boxH + 2f * pad).roundToInt().coerceIn(1, 4096)
    val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    if (item.text.isNotBlank()) {
      val canvas = Canvas(bitmap)
      canvas.scale(scale.w, scale.h, w / 2f, h / 2f)
      drawMemeLines(canvas, item.style, fit, w / 2f, h / 2f, rectW, rectH)
    }
    return MemeTextImage(bitmap, fit, pad)
  }
}
