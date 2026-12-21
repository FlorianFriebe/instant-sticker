package com.frieb.wasticker.widgets

import com.frieb.wasticker.packs.StickerPackStore
import java.util.Calendar
import kotlin.math.roundToInt

/** Pure Kotlin statistics, showcase selection, and responsive size-class helpers for homescreen widgets. */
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
    val topPacks: List<PackFillSummary>,
    val todayCount: Int = 0,
    val weekCount: Int = 0,
    val streakDays: Int = 0,
    val animatedPercent: Int = 0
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

    val totalStickers = animatedCount + staticCount
    val dailyActivity = buildDailyActivity(allRealStickers, nowMs)
    val todayCount = dailyActivity.lastOrNull()?.count ?: 0
    val weekCount = dailyActivity.sumOf { it.count }
    val streakDays = computeStreakDays(allRealStickers, nowMs)
    val animatedPercent = if (totalStickers > 0) {
      ((animatedCount * 100f) / totalStickers).roundToInt().coerceIn(0, 100)
    } else {
      0
    }

    val topPacks = summaries
      .sortedByDescending { it.count }
      .take(TOP_PACKS_LIMIT)

    return Snapshot(
      totalStickers = totalStickers,
      totalPacks = packs.size,
      totalCapacity = packs.size * StickerPackStore.MAX_STICKERS,
      animatedCount = animatedCount,
      staticCount = staticCount,
      syncedPacks = syncedPacks,
      pendingPacks = packs.size - syncedPacks,
      dailyActivity = dailyActivity,
      topPacks = topPacks,
      todayCount = todayCount,
      weekCount = weekCount,
      streakDays = streakDays,
      animatedPercent = animatedPercent
    )
  }

  fun selectShowcaseStickers(
    packs: List<StickerPackStore.PackRecord>,
    config: Config,
    maxCount: Int = 8
  ): List<Pair<String, StickerPackStore.StickerEntry>> {
    val limit = maxCount.coerceAtLeast(0)
    if (limit == 0) return emptyList()

    return when (config.showcaseMode) {
      ShowcaseMode.SINGLE -> {
        val pinnedPackId = config.singlePackId
        val pinnedFile = config.singleFileName
        val pinned = if (!pinnedPackId.isNullOrBlank() && !pinnedFile.isNullOrBlank()) {
          packs.firstOrNull { it.identifier == pinnedPackId }
            ?.stickers
            ?.firstOrNull { !it.isPlaceholder && it.fileName == pinnedFile }
            ?.let { pinnedPackId to it }
        } else {
          null
        }
        if (pinned != null) {
          listOf(pinned)
        } else {
          newestRealStickers(packs, 1)
        }
      }
      ShowcaseMode.PACKS -> {
        val matched = if (config.packIds.isNotEmpty()) {
          packs.filter { it.identifier in config.packIds }
        } else {
          emptyList()
        }
        val source = matched.ifEmpty { packs }
        newestRealStickers(source, limit)
      }
      ShowcaseMode.ALL -> newestRealStickers(packs, limit)
    }
  }

  fun showcaseLabel(
    packs: List<StickerPackStore.PackRecord>,
    config: Config
  ): String = when (config.showcaseMode) {
    ShowcaseMode.SINGLE -> {
      val pinnedPackId = config.singlePackId
      val pinnedFile = config.singleFileName
      val pinnedPack = if (!pinnedPackId.isNullOrBlank() && !pinnedFile.isNullOrBlank()) {
        packs.firstOrNull { pack ->
          pack.identifier == pinnedPackId &&
            pack.stickers.any { !it.isPlaceholder && it.fileName == pinnedFile }
        }
      } else {
        null
      }
      pinnedPack?.name ?: "Sticker"
    }
    ShowcaseMode.PACKS -> {
      val selected = if (config.packIds.isNotEmpty()) {
        packs.filter { it.identifier in config.packIds }
      } else {
        emptyList()
      }
      when {
        selected.size == 1 -> selected.first().name
        selected.size > 1 -> "${selected.size} Packs"
        else -> "Alle Sticker"
      }
    }
    ShowcaseMode.ALL -> "Alle Sticker"
  }

  fun sizeClass(minWidthDp: Int, minHeightDp: Int): WidgetSizeClass = when {
    minWidthDp >= 220 && minHeightDp >= 200 -> WidgetSizeClass.LARGE_4X3
    minWidthDp >= 220 && minHeightDp >= 110 -> WidgetSizeClass.MEDIUM_4X2
    minWidthDp >= 220 -> WidgetSizeClass.STRIP_4X1
    minWidthDp >= 110 && minHeightDp >= 110 -> WidgetSizeClass.SQUARE_2X2
    minWidthDp >= 110 -> WidgetSizeClass.WIDE_2X1
    else -> WidgetSizeClass.COMPACT_1X1
  }

  private fun newestRealStickers(
    packs: List<StickerPackStore.PackRecord>,
    limit: Int
  ): List<Pair<String, StickerPackStore.StickerEntry>> {
    val all = ArrayList<Pair<String, StickerPackStore.StickerEntry>>()
    for (pack in packs) {
      for (sticker in pack.stickers) {
        if (!sticker.isPlaceholder) {
          all.add(pack.identifier to sticker)
        }
      }
    }
    return all
      .sortedByDescending { it.second.createdAt }
      .take(limit)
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

  private fun computeStreakDays(
    stickers: List<StickerPackStore.StickerEntry>,
    nowMs: Long
  ): Int {
    if (stickers.isEmpty()) return 0
    val tomorrowStart = startOfDayOffset(nowMs, 1).timeInMillis
    val activeDays = HashSet<Int>()
    val cal = Calendar.getInstance()
    for (sticker in stickers) {
      val ts = sticker.createdAt
      if (ts <= 0L || ts >= tomorrowStart) continue
      cal.timeInMillis = ts
      activeDays.add(dayKey(cal))
    }
    if (activeDays.isEmpty()) return 0

    val todayKey = dayKey(startOfDayOffset(nowMs, 0))
    val yesterdayKey = dayKey(startOfDayOffset(nowMs, -1))
    val startOffset = when {
      todayKey in activeDays -> 0
      yesterdayKey in activeDays -> -1
      else -> return 0
    }

    var streak = 0
    var offset = startOffset
    while (streak < activeDays.size && dayKey(startOfDayOffset(nowMs, offset)) in activeDays) {
      streak++
      offset--
    }
    return streak
  }

  private fun dayKey(cal: Calendar): Int =
    cal.get(Calendar.YEAR) * 1000 + cal.get(Calendar.DAY_OF_YEAR)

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
    Calendar.MONDAY -> "Mo"
    Calendar.TUESDAY -> "Di"
    Calendar.WEDNESDAY -> "Mi"
    Calendar.THURSDAY -> "Do"
    Calendar.FRIDAY -> "Fr"
    Calendar.SATURDAY -> "Sa"
    Calendar.SUNDAY -> "So"
    else -> ""
  }
}
