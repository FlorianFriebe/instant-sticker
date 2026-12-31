/** Pure layout, zoom, selection and label math for the native Android gallery grid. */
package com.frieb.wasticker.gallery

import java.util.Calendar
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** Pure geometry, pinch-zoom, drag-select and formatting rules for [GalleryGridView]. */
object GalleryLayoutMath {
  /** Shared grid gap between tiles (dp), mirrored from `GridLayout.gap` in src/theme.ts. */
  const val TILE_GAP_DP = 6f

  /** Shared horizontal margin of full-width grids (dp), mirrored from `GridLayout.edgeInset`. */
  const val EDGE_INSET_DP = 12f

  /** Responsive corner radius (dp), mirrored from `gridTileRadius` in src/theme.ts. */
  fun cornerRadiusDp(columns: Int): Float =
    when {
      columns >= 5 -> 8f
      columns == 4 -> 10f
      else -> 12f
    }

  /**
   * Exact left/right ItemDecoration insets for column [col] of a [columns]-wide grid so every
   * column gets the identical content width and every adjacent pair shares exactly [gapPx].
   */
  fun columnHorizontalInsets(
    col: Int,
    columns: Int,
    gapPx: Int,
  ): Pair<Int, Int> {
    if (columns <= 1 || gapPx <= 0) return 0 to 0
    val left = col * gapPx / columns
    val right = gapPx - (col + 1) * gapPx / columns
    return left to right
  }

  /** Square tile side in pixels for a grid [widthPx] wide with [columns] columns. */
  fun tileSizePx(
    widthPx: Int,
    columns: Int,
    insetPx: Int,
    gapPx: Int,
  ): Int {
    if (widthPx <= 0 || columns <= 0) return 0
    val usable = widthPx - insetPx * 2 - gapPx * (columns - 1)
    return max(1, usable / columns)
  }

  /** Quantised thumbnail decode bucket in px so pinch steps reuse cached RAM bitmaps. */
  fun thumbBucketPx(tileSizePx: Int): Int =
    when {
      tileSizePx <= 150 -> 160
      tileSizePx <= 220 -> 224
      tileSizePx <= 280 -> 288
      else -> 320
    }

  /** Number of skeleton rows required to fill [heightPx] cleanly. */
  fun skeletonRowsFor(
    tileSizePx: Int,
    gapPx: Int,
    heightPx: Int,
  ): Int {
    if (tileSizePx <= 0 || heightPx <= 0) return 6
    val pitch = tileSizePx + gapPx
    return ceil(heightPx.toDouble() / pitch).toInt().coerceIn(4, 16)
  }

  /**
   * How far the grid is scrolled from its very top, from the first visible tile: its row's place at the top
   * ([rowPx] per row below [topPaddingPx]) minus where it stands now. Never negative.
   */
  fun scrolledPx(
    firstIndex: Int,
    firstTopPx: Int,
    columns: Int,
    rowPx: Int,
    topPaddingPx: Int,
  ): Int = max(0, firstIndex.coerceAtLeast(0) / max(1, columns) * rowPx + topPaddingPx - firstTopPx)

  /**
   * How far a grid shrunk by the pinch ([scale] around [pivotPx]) has to go up so that its first row, unscaled
   * at [firstTopPx], does not sink below [wantedTopPx] and leave a gap under the filter row.
   */
  fun shrunkTopLift(
    firstTopPx: Float,
    wantedTopPx: Float,
    pivotPx: Float,
    scale: Float,
  ): Float {
    if (scale >= 1f) return 0f
    return max(0f, pivotPx + (firstTopPx - pivotPx) * scale - wantedTopPx)
  }

  /** "m:ss", at least 0:01. */
  fun formatDuration(durationMs: Long): String {
    val totalSec = max(1L, ((durationMs + 500L) / 1000L))
    val m = totalSec / 60L
    val s = totalSec % 60L
    return if (s < 10L) "$m:0$s" else "$m:$s"
  }

  private val MONTHS_DE =
    arrayOf("Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez")

  /** Short German month label (adds the year when it differs from [nowYear]). */
  fun monthLabel(
    dateAddedSec: Long,
    nowYear: Int,
  ): String {
    if (dateAddedSec <= 0L) return ""
    val cal = Calendar.getInstance().apply { timeInMillis = dateAddedSec * 1000L }
    val month = MONTHS_DE[cal.get(Calendar.MONTH).coerceIn(0, 11)]
    val year = cal.get(Calendar.YEAR)
    return if (year == nowYear) month else "$month $year"
  }

  /** Rubber-banded visual scale factor around 1.0 during a two-finger pinch gesture. */
  fun clampVisualScale(
    rawScale: Float,
    canZoomIn: Boolean,
    canZoomOut: Boolean,
  ): Float {
    val minS = if (canZoomOut) 0.72f else 0.92f
    val maxS = if (canZoomIn) 1.38f else 1.08f
    return rawScale.coerceIn(minS, maxS)
  }

  /**
   * Computes the next column count if [cumulativeScale] crossed a step threshold.
   * Spreading fingers (> 1) decreases columns (larger tiles); pinching (< 1) increases columns.
   */
  fun pinchStepTarget(
    currentColumns: Int,
    cumulativeScale: Float,
    minColumns: Int,
    maxColumns: Int,
    stepRatio: Float = 1.24f,
  ): Int? =
    when {
      cumulativeScale >= stepRatio && currentColumns > minColumns -> currentColumns - 1
      cumulativeScale <= 1f / stepRatio && currentColumns < maxColumns -> currentColumns + 1
      else -> null
    }

  /**
   * Computes the target selection ID list when long-press dragging from [anchor] to [target]
   * starting from [base] selection. Preserves tap/drag order and never duplicates IDs.
   */
  fun dragSelection(
    base: List<String>,
    allIds: List<String>,
    anchor: Int,
    target: Int,
    adding: Boolean,
  ): List<String> {
    if (allIds.isEmpty()) return base
    val a = anchor.coerceIn(0, allIds.lastIndex)
    val b = target.coerceIn(0, allIds.lastIndex)
    val lo = min(a, b)
    val hi = max(a, b)
    val range = if (a <= b) allIds.subList(lo, hi + 1) else allIds.subList(lo, hi + 1).asReversed()
    val rangeSet = range.toHashSet()
    return if (adding) {
      val result = ArrayList<String>(base.size + range.size)
      val seen = HashSet<String>(base.size + range.size)
      for (id in base) {
        if (seen.add(id)) result.add(id)
      }
      for (id in range) {
        if (seen.add(id)) result.add(id)
      }
      result
    } else {
      base.filter { it !in rangeSet }
    }
  }

  /**
   * Edge auto-scroll strength between -1 and 1 when dragging near top or bottom edges of a list.
   * Returns 0 outside the edge zone.
   */
  fun edgeScrollStrength(
    y: Float,
    viewHeight: Float,
    edgePx: Float,
  ): Float {
    if (viewHeight <= 0f || edgePx <= 0f) return 0f
    return when {
      y < edgePx -> -((edgePx - max(0f, y)) / edgePx).coerceIn(0f, 1f)
      y > viewHeight - edgePx -> ((min(viewHeight, y) - (viewHeight - edgePx)) / edgePx).coerceIn(0f, 1f)
      else -> 0f
    }
  }

  /** Row pitch offset needed to keep item [anchorIndex] at [focalY] inside a [columns]-wide grid. */
  fun anchorScrollOffset(
    anchorIndex: Int,
    columns: Int,
    tileSizePx: Int,
    gapPx: Int,
    topPaddingPx: Int,
    focalY: Float,
    anchorFracY: Float,
  ): Pair<Int, Int> {
    val pitch = tileSizePx + gapPx
    val row = if (columns > 0) anchorIndex / columns else 0
    val rowStartIndex = row * max(1, columns)
    val offset = (focalY - anchorFracY * pitch - topPaddingPx).roundToInt()
    return rowStartIndex to offset
  }

  /** Clamps a persisted or requested column count between [minColumns] and [maxColumns]. */
  fun clampColumns(
    columns: Int,
    minColumns: Int,
    maxColumns: Int,
  ): Int = columns.coerceIn(min(minColumns, maxColumns), max(minColumns, maxColumns))

  /** Fast stable 64-bit ID from a MediaStore string id ("1_42") for RecyclerView stable IDs. */
  fun stableId(id: String): Long {
    var h = 1125899906842597L
    for (i in id.indices) {
      h = 31L * h + id[i].code.toLong()
    }
    return abs(h)
  }

  /** Item index at screen [fraction] (0 to 1) for fast-scroll scrubber jumps. */
  fun indexForFraction(
    fraction: Float,
    itemCount: Int,
    columns: Int,
  ): Int {
    if (itemCount <= 0 || columns <= 0) return 0
    val rows = ceil(itemCount.toDouble() / columns).toInt()
    val row = floor((rows - 1).coerceAtLeast(0) * fraction.coerceIn(0f, 1f)).toInt()
    return (row * columns).coerceIn(0, itemCount - 1)
  }
}
