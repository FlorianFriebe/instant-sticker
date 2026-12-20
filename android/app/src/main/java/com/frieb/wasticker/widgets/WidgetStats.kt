package com.frieb.wasticker.widgets

import com.frieb.wasticker.packs.StickerPackStore
import java.util.Calendar

/** Pure Kotlin statistics and responsive size-class helpers for homescreen widgets. */
data class PackFillSummary(
  val id: String,
  val name: String,
  val count: Int,
  val capacity: Int,
  val animated: Boolean,
  val synced: Boolean
)

data class DayCount(
  val label: String,
  val count: Int
)

enum class WidgetSizeClass {
  COMPACT_1X1,
  WIDE_2X1,
  SQUARE_2X2,
  STRIP_4X1,
  MEDIUM_4X2,
  LARGE_4X3
}

object WidgetStats {
  private const val DAYS_WINDOW = 7
  private const val TOP_PACKS_LIMIT = 3

  data class Snapshot(
    val totalStickers: Int,
    val totalPacks: Int,
    val totalCapacity: Int,
    val animatedCount: Int,
    val staticCount: Int,
    val syncedPacks: Int,
    val pendingPacks: Int,
    val dailyActivity: List<DayCount>,
    val topPacks: List<PackFillSummary>
  )

  fun compute(
    packs: List<StickerPackStore.PackRecord>,
    nowMs: Long = System.currentTimeMillis()
  ): Snapshot {
    var animatedCount = 0
    var staticCount = 0
    var syncedPacks = 0
    val summaries = ArrayList<PackFillSummary>(packs.size)
    val allRealStickers = ArrayList<StickerPackStore.StickerEntry>()

    for (pack in packs) {
      if (pack.addedToWhatsApp) syncedPacks++
      var realCount = 0
      for (sticker in pack.stickers) {
        if (!sticker.isPlaceholder) {
          realCount++
          allRealStickers.add(sticker)
        }
      }
      if (pack.animated) {
        animatedCount += realCount
      } else {
        staticCount += realCount
      }
      summaries.add(
        PackFillSummary(
          id = pack.identifier,
          name = pack.name,
          count = realCount,
          capacity = StickerPackStore.MAX_STICKERS,
          animated = pack.animated,
          synced = pack.addedToWhatsApp
        )
      )
    }

    val topPacks = summaries
      .sortedByDescending { it.count }
      .take(TOP_PACKS_LIMIT)

    return Snapshot(
      totalStickers = animatedCount + staticCount,
      totalPacks = packs.size,
      totalCapacity = packs.size * StickerPackStore.MAX_STICKERS,
      animatedCount = animatedCount,
      staticCount = staticCount,
      syncedPacks = syncedPacks,
      pendingPacks = packs.size - syncedPacks,
      dailyActivity = buildDailyActivity(allRealStickers, nowMs),
      topPacks = topPacks
    )
  }

  fun sizeClass(minWidthDp: Int, minHeightDp: Int): WidgetSizeClass = when {
    minWidthDp >= 220 && minHeightDp >= 200 -> WidgetSizeClass.LARGE_4X3
    minWidthDp >= 220 && minHeightDp >= 110 -> WidgetSizeClass.MEDIUM_4X2
    minWidthDp >= 220 -> WidgetSizeClass.STRIP_4X1
    minWidthDp >= 110 && minHeightDp >= 110 -> WidgetSizeClass.SQUARE_2X2
    minWidthDp >= 110 -> WidgetSizeClass.WIDE_2X1
    else -> WidgetSizeClass.COMPACT_1X1
  }

  private fun buildDailyActivity(
    stickers: List<StickerPackStore.StickerEntry>,
    nowMs: Long
  ): List<DayCount> {
    val starts = LongArray(DAYS_WINDOW + 1)
    val labels = Array(DAYS_WINDOW) { "" }
    val counts = IntArray(DAYS_WINDOW)

    for (i in 0..DAYS_WINDOW) {
      val cal = startOfDayOffset(nowMs, i - (DAYS_WINDOW - 1))
      starts[i] = cal.timeInMillis
      if (i < DAYS_WINDOW) {
        labels[i] = germanWeekdayInitial(cal.get(Calendar.DAY_OF_WEEK))
      }
    }

    val windowStart = starts[0]
    val windowEnd = starts[DAYS_WINDOW]
    for (sticker in stickers) {
      val ts = sticker.createdAt
      if (ts < windowStart || ts >= windowEnd) continue
      for (i in 0 until DAYS_WINDOW) {
        if (ts >= starts[i] && ts < starts[i + 1]) {
          counts[i]++
          break
        }
      }
    }

    return List(DAYS_WINDOW) { i -> DayCount(label = labels[i], count = counts[i]) }
  }

  private fun startOfDayOffset(nowMs: Long, dayOffset: Int): Calendar =
    Calendar.getInstance().apply {
      timeInMillis = nowMs
      set(Calendar.HOUR_OF_DAY, 0)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
      add(Calendar.DAY_OF_YEAR, dayOffset)
    }

  private fun germanWeekdayInitial(dayOfWeek: Int): String = when (dayOfWeek) {
    Calendar.MONDAY -> "M"
    Calendar.TUESDAY -> "D"
    Calendar.WEDNESDAY -> "M"
    Calendar.THURSDAY -> "D"
    Calendar.FRIDAY -> "F"
    Calendar.SATURDAY -> "S"
    Calendar.SUNDAY -> "S"
    else -> ""
  }
}
