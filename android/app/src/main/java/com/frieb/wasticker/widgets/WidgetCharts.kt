package com.frieb.wasticker.widgets

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import kotlin.math.min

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
    val strokeWidth = (size * 0.115f).coerceAtLeast(4f)
    val radius = ((size - strokeWidth) / 2f - 2f).coerceAtLeast(1f)
    val cx = w / 2f
    val cy = h / 2f
    val oval = RectF(cx - radius, cy - radius, cx + radius, cy + radius)

    val ringPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      this.strokeWidth = strokeWidth
      strokeCap = Paint.Cap.ROUND
    }

    ringPaint.color = palette.track
    canvas.drawArc(oval, 0f, 360f, false, ringPaint)

    if (snapshot.totalStickers > 0) {
      val fillRatio = if (snapshot.totalCapacity > 0) {
        (snapshot.totalStickers.toFloat() / snapshot.totalCapacity).coerceIn(0.05f, 1f)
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
      textSize = (size * 0.25f).coerceAtLeast(10f)
      typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
    }
    val subPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = palette.textSecondary
      textAlign = Paint.Align.CENTER
      textSize = (size * 0.115f).coerceAtLeast(8f)
      typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
    }

    val countY = cy + (countPaint.textSize * 0.12f)
    val subY = countY + (subPaint.textSize * 1.35f)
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
    val labelSize = (h * 0.16f).coerceIn(10f, 28f)
    val labelBaseline = h - labelSize * 0.25f
    val barBottom = (labelBaseline - labelSize * 1.15f).coerceAtLeast(4f)
    val barTopMin = h * 0.08f
    val maxBarHeight = (barBottom - barTopMin).coerceAtLeast(4f)

    val slotWidth = w.toFloat() / days.size
    val barWidth = (slotWidth * 0.44f).coerceIn(6f, 36f)
    val cornerRadius = barWidth / 2f
    val stubHeight = (maxBarHeight * 0.12f).coerceIn(barWidth * 0.5f, maxBarHeight)

    val peakVal = days.maxOfOrNull { it.count } ?: 0
    val scaleMax = peakVal.coerceAtLeast(1)

    val barPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
    val labelPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      textAlign = Paint.Align.CENTER
      textSize = labelSize
    }
    val normalTypeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
    val boldTypeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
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
      rect.set(cx - barWidth / 2f, barBottom - barHeight, cx + barWidth / 2f, barBottom)
      canvas.drawRoundRect(rect, cornerRadius, cornerRadius, barPaint)

      labelPaint.color = if (isToday) palette.textPrimary else palette.textSecondary
      labelPaint.typeface = if (isToday) boldTypeface else normalTypeface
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
    val textSize = (rowHeight * 0.34f).coerceIn(10f, 32f)
    val barHeight = (rowHeight * 0.22f).coerceIn(4f, 18f)
    val barRadius = barHeight / 2f

    val namePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = palette.textPrimary
      textAlign = Paint.Align.LEFT
      this.textSize = textSize
      typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
    }
    val countPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = palette.textSecondary
      textAlign = Paint.Align.RIGHT
      this.textSize = textSize * 0.92f
      typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
    }
    val barPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
    val rect = RectF()

    visible.forEachIndexed { index, pack ->
      val rowTop = index * rowHeight
      val textBaseline = rowTop + rowHeight * 0.44f
      val countText = "${pack.count}/${pack.capacity}"
      val countWidth = countPaint.measureText(countText)
      val maxNameWidth = (w - countWidth - textSize * 0.8f).coerceAtLeast(0f)
      val displayName = ellipsize(pack.name, namePaint, maxNameWidth)

      canvas.drawText(displayName, 0f, textBaseline, namePaint)
      canvas.drawText(countText, w.toFloat(), textBaseline, countPaint)

      val barTop = rowTop + rowHeight * 0.62f
      barPaint.color = palette.track
      rect.set(0f, barTop, w.toFloat(), barTop + barHeight)
      canvas.drawRoundRect(rect, barRadius, barRadius, barPaint)

      val ratio = if (pack.capacity > 0) (pack.count.toFloat() / pack.capacity).coerceIn(0f, 1f) else 0f
      if (ratio > 0f) {
        val fillWidth = (w * ratio).coerceAtLeast(barHeight)
        barPaint.color = palette.accent
        rect.set(0f, barTop, fillWidth, barTop + barHeight)
        canvas.drawRoundRect(rect, barRadius, barRadius, barPaint)
      }
    }

    return bitmap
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
