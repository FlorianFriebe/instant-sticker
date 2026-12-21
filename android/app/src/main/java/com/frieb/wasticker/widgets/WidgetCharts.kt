package com.frieb.wasticker.widgets

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import kotlin.math.min
import kotlin.math.roundToInt

/** Anti-aliased Canvas/Bitmap chart renderers for Android RemoteViews homescreen widgets. */
data class ChartPalette(
  val track: Int,
  val accent: Int,
  val secondary: Int,
  val textPrimary: Int,
  val textSecondary: Int
)

object WidgetCharts {
  private const val MAX_PACK_BARS = 3

  fun renderDonutRing(
    snapshot: WidgetStats.Snapshot,
    widthPx: Int,
    heightPx: Int,
    palette: ChartPalette
  ): Bitmap {
    val w = widthPx.coerceAtLeast(1)
    val h = heightPx.coerceAtLeast(1)
    val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)

    val size = min(w, h).toFloat()
    val strokeWidth = (size * 0.145f).coerceAtLeast(6f)
    val radius = ((size - strokeWidth) / 2f - 2f).coerceAtLeast(1f)
    val cx = w / 2f
    val cy = h / 2f
    val oval = RectF(cx - radius, cy - radius, cx + radius, cy + radius)

    // Subtle inner ring halo for crisp contrast around the hero counter
    val innerRadius = (radius - strokeWidth * 0.62f).coerceAtLeast(1f)
    val haloPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      this.strokeWidth = (strokeWidth * 0.16f).coerceAtLeast(1.5f)
      color = applyAlpha(palette.track, 0.45f)
    }
    canvas.drawCircle(cx, cy, innerRadius, haloPaint)

    val ringPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      this.strokeWidth = strokeWidth
      strokeCap = Paint.Cap.ROUND
    }

    ringPaint.color = palette.track
    canvas.drawArc(oval, 0f, 360f, false, ringPaint)

    if (snapshot.totalStickers > 0) {
      val fillRatio = if (snapshot.totalCapacity > 0) {
        (snapshot.totalStickers.toFloat() / snapshot.totalCapacity).coerceIn(0.08f, 1f)
      } else {
        1f
      }
      val totalSweep = 360f * fillRatio
      val hasBoth = snapshot.animatedCount > 0 && snapshot.staticCount > 0

      if (hasBoth) {
        val staticSweep = totalSweep * (snapshot.staticCount.toFloat() / snapshot.totalStickers)
        val animatedSweep = totalSweep - staticSweep
        ringPaint.color = palette.secondary
        canvas.drawArc(oval, -90f + staticSweep, animatedSweep, false, ringPaint)
        ringPaint.color = palette.accent
        canvas.drawArc(oval, -90f, staticSweep, false, ringPaint)
      } else {
        ringPaint.color = palette.accent
        canvas.drawArc(oval, -90f, totalSweep, false, ringPaint)
      }
    }

    val countPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = palette.textPrimary
      textAlign = Paint.Align.CENTER
      textSize = (size * 0.30f).coerceAtLeast(12f)
      typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
    }
    val subPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = palette.textSecondary
      textAlign = Paint.Align.CENTER
      textSize = (size * 0.115f).coerceAtLeast(8f)
      typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
    }

    val countY = cy + (countPaint.textSize * 0.14f)
    val subY = countY + (subPaint.textSize * 1.45f)
    canvas.drawText(snapshot.totalStickers.toString(), cx, countY, countPaint)
    canvas.drawText("Sticker", cx, subY, subPaint)

    return bitmap
  }

  fun renderActivityBars(
    days: List<DayCount>,
    widthPx: Int,
    heightPx: Int,
    palette: ChartPalette
  ): Bitmap {
    val w = widthPx.coerceAtLeast(1)
    val h = heightPx.coerceAtLeast(1)
    val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    if (days.isEmpty()) return bitmap

    val canvas = Canvas(bitmap)
    val labelSize = (h * 0.165f).coerceIn(10f, 26f)
    val valueSize = (h * 0.145f).coerceIn(9f, 24f)
    val labelBaseline = h - labelSize * 0.22f
    val barBottom = (labelBaseline - labelSize * 1.18f).coerceAtLeast(4f)
    val barTopMin = (valueSize * 1.38f).coerceAtMost((barBottom - 4f).coerceAtLeast(0f))
    val maxBarHeight = (barBottom - barTopMin).coerceAtLeast(4f)

    val slotWidth = w.toFloat() / days.size
    val barWidth = (slotWidth * 0.54f).coerceIn(8f, 44f)
    val cornerRadius = barWidth / 2f
    val stubHeight = (maxBarHeight * 0.14f).coerceIn(barWidth * 0.5f, maxBarHeight)

    val peakVal = days.maxOfOrNull { it.count } ?: 0
    val scaleMax = peakVal.coerceAtLeast(1)

    val boldTypeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
    val barPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
    val labelPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      textAlign = Paint.Align.CENTER
      textSize = labelSize
      typeface = boldTypeface
    }
    val valuePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      textAlign = Paint.Align.CENTER
      textSize = valueSize
      typeface = boldTypeface
    }
    val rect = RectF()

    days.forEachIndexed { index, day ->
      val cx = slotWidth * (index + 0.5f)
      val isToday = index == days.lastIndex
      val isPeak = peakVal > 0 && day.count == peakVal

      val barHeight = if (day.count <= 0) {
        stubHeight
      } else {
        stubHeight + (maxBarHeight - stubHeight) * (day.count.toFloat() / scaleMax)
      }

      barPaint.color = when {
        day.count <= 0 -> palette.track
        isToday || isPeak -> palette.accent
        else -> palette.secondary
      }
      val barTop = barBottom - barHeight
      rect.set(cx - barWidth / 2f, barTop, cx + barWidth / 2f, barBottom)
      canvas.drawRoundRect(rect, cornerRadius, cornerRadius, barPaint)

      if (day.count > 0) {
        valuePaint.color = if (isToday || isPeak) palette.textPrimary else palette.textSecondary
        val valueY = (barTop - valueSize * 0.28f).coerceAtLeast(valueSize)
        canvas.drawText(day.count.toString(), cx, valueY, valuePaint)
      }

      labelPaint.color = if (isToday) palette.textPrimary else palette.textSecondary
      canvas.drawText(day.label, cx, labelBaseline, labelPaint)
    }

    return bitmap
  }

  fun renderPackBars(
    packs: List<PackFillSummary>,
    widthPx: Int,
    heightPx: Int,
    palette: ChartPalette
  ): Bitmap {
    val w = widthPx.coerceAtLeast(1)
    val h = heightPx.coerceAtLeast(1)
    val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val visible = packs.take(MAX_PACK_BARS)
    if (visible.isEmpty()) return bitmap

    val canvas = Canvas(bitmap)
    val rowHeight = h.toFloat() / MAX_PACK_BARS
    val textSize = (rowHeight * 0.36f).coerceIn(11f, 34f)
    val barHeight = (rowHeight * 0.28f).coerceIn(6f, 22f)
    val barRadius = barHeight / 2f
    val dotRadius = (textSize * 0.24f).coerceIn(3f, 7f)
    val boldTypeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)

    val namePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = palette.textPrimary
      textAlign = Paint.Align.LEFT
      this.textSize = textSize
      typeface = boldTypeface
    }
    val countPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = palette.textSecondary
      textAlign = Paint.Align.RIGHT
      this.textSize = textSize * 0.90f
      typeface = boldTypeface
    }
    val barPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
    val dotPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
    val rect = RectF()

    visible.forEachIndexed { index, pack ->
      val rowTop = index * rowHeight
      val textBaseline = rowTop + rowHeight * 0.44f
      val pct = if (pack.capacity > 0) {
        ((pack.count * 100f) / pack.capacity).roundToInt().coerceIn(0, 100)
      } else {
        0
      }
      val countText = "${pack.count}/${pack.capacity} · $pct%"
      val countWidth = countPaint.measureText(countText)

      dotPaint.color = if (pack.animated) palette.secondary else palette.accent
      val dotCy = textBaseline - textSize * 0.30f
      canvas.drawCircle(dotRadius, dotCy, dotRadius, dotPaint)

      val nameStartX = dotRadius * 2f + textSize * 0.35f
      val maxNameWidth = (w - nameStartX - countWidth - textSize * 0.6f).coerceAtLeast(0f)
      val displayName = ellipsize(pack.name, namePaint, maxNameWidth)

      canvas.drawText(displayName, nameStartX, textBaseline, namePaint)
      canvas.drawText(countText, w.toFloat(), textBaseline, countPaint)

      val barTop = rowTop + rowHeight * 0.60f
      barPaint.color = palette.track
      rect.set(0f, barTop, w.toFloat(), barTop + barHeight)
      canvas.drawRoundRect(rect, barRadius, barRadius, barPaint)

      val ratio = if (pack.capacity > 0) (pack.count.toFloat() / pack.capacity).coerceIn(0f, 1f) else 0f
      if (ratio > 0f) {
        val fillWidth = (w * ratio).coerceAtLeast(barHeight)
        barPaint.color = if (pack.animated) palette.secondary else palette.accent
        rect.set(0f, barTop, fillWidth, barTop + barHeight)
        canvas.drawRoundRect(rect, barRadius, barRadius, barPaint)
      }
    }

    return bitmap
  }

  fun renderSplitBar(
    animatedCount: Int,
    staticCount: Int,
    widthPx: Int,
    heightPx: Int,
    palette: ChartPalette
  ): Bitmap {
    val w = widthPx.coerceAtLeast(1)
    val h = heightPx.coerceAtLeast(1)
    val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)

    val safeStatic = staticCount.coerceAtLeast(0)
    val safeAnimated = animatedCount.coerceAtLeast(0)
    val total = safeStatic + safeAnimated

    val textSize = (h * 0.34f).coerceIn(10f, 26f)
    val barHeight = (h * 0.32f).coerceIn(6f, 22f)
    val barRadius = barHeight / 2f
    val dotRadius = (textSize * 0.24f).coerceIn(3f, 6f)
    val boldTypeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)

    val leftPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = palette.textPrimary
      textAlign = Paint.Align.LEFT
      this.textSize = textSize
      typeface = boldTypeface
    }
    val rightPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = palette.textSecondary
      textAlign = Paint.Align.RIGHT
      this.textSize = textSize
      typeface = boldTypeface
    }
    val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }

    val labelBaseline = h * 0.42f
    val dotCy = labelBaseline - textSize * 0.30f

    fillPaint.color = palette.accent
    canvas.drawCircle(dotRadius, dotCy, dotRadius, fillPaint)
    val leftTextX = dotRadius * 2f + textSize * 0.32f
    canvas.drawText("Statisch $safeStatic", leftTextX, labelBaseline, leftPaint)

    val rightLabel = "Animiert $safeAnimated"
    val rightTextX = w.toFloat() - dotRadius * 2f - textSize * 0.32f
    fillPaint.color = palette.secondary
    canvas.drawCircle(w.toFloat() - dotRadius, dotCy, dotRadius, fillPaint)
    canvas.drawText(rightLabel, rightTextX, labelBaseline, rightPaint)

    val barTop = (h * 0.58f).coerceAtMost((h - barHeight).coerceAtLeast(0f))
    val barBottom = (barTop + barHeight).coerceAtMost(h.toFloat())
    val trackRect = RectF(0f, barTop, w.toFloat(), barBottom)

    fillPaint.color = palette.track
    canvas.drawRoundRect(trackRect, barRadius, barRadius, fillPaint)

    if (total > 0) {
      val clipPath = Path().apply {
        addRoundRect(trackRect, barRadius, barRadius, Path.Direction.CW)
      }
      val save = canvas.save()
      canvas.clipPath(clipPath)

      when {
        safeStatic > 0 && safeAnimated > 0 -> {
          val gap = (barHeight * 0.22f).coerceIn(2f, 5f)
          val minSeg = barHeight.coerceAtMost(w * 0.45f)
          val splitX = (w * (safeStatic.toFloat() / total)).coerceIn(minSeg, (w - minSeg).coerceAtLeast(minSeg))
          fillPaint.color = palette.accent
          canvas.drawRect(0f, barTop, (splitX - gap / 2f).coerceAtLeast(0f), barBottom, fillPaint)
          fillPaint.color = palette.secondary
          canvas.drawRect((splitX + gap / 2f).coerceAtMost(w.toFloat()), barTop, w.toFloat(), barBottom, fillPaint)
        }
        safeStatic > 0 -> {
          fillPaint.color = palette.accent
          canvas.drawRect(trackRect, fillPaint)
        }
        else -> {
          fillPaint.color = palette.secondary
          canvas.drawRect(trackRect, fillPaint)
        }
      }

      canvas.restoreToCount(save)
    }

    return bitmap
  }

  private fun applyAlpha(color: Int, factor: Float): Int {
    val a = (Color.alpha(color) * factor.coerceIn(0f, 1f)).roundToInt().coerceIn(0, 255)
    return Color.argb(a, Color.red(color), Color.green(color), Color.blue(color))
  }

  private fun ellipsize(text: String, paint: Paint, maxWidth: Float): String {
    if (text.isEmpty() || maxWidth <= 0f) return ""
    if (paint.measureText(text) <= maxWidth) return text
    val ellipsis = "…"
    val available = (maxWidth - paint.measureText(ellipsis)).coerceAtLeast(0f)
    val fit = paint.breakText(text, true, available, null)
    return if (fit <= 0) ellipsis else text.substring(0, fit).trimEnd() + ellipsis
  }
}
