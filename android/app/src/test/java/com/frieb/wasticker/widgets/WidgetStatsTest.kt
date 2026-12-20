package com.frieb.wasticker.widgets

import com.frieb.wasticker.packs.StickerPackStore
import java.util.Calendar
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Unit tests for pure widget statistics and responsive size-class classification. */
class WidgetStatsTest {

  private fun entry(
    name: String,
    createdAt: Long,
    placeholder: Boolean = false
  ) = StickerPackStore.StickerEntry(name, listOf("😀"), placeholder, 1024L, createdAt)

  private fun pack(
    id: String,
    name: String = id,
    animated: Boolean = false,
    synced: Boolean = false,
    vararg stickers: StickerPackStore.StickerEntry
  ) = StickerPackStore.PackRecord(
    identifier = id,
    name = name,
    publisher = "Instant Sticker",
    trayImageFile = "tray.png",
    animated = animated,
    imageDataVersion = 1L,
    addedToWhatsApp = synced,
    stickers = stickers.toMutableList()
  )

  private fun localTime(year: Int, month: Int, day: Int, hour: Int = 12): Long =
    Calendar.getInstance().apply {
      set(Calendar.YEAR, year)
      set(Calendar.MONTH, month)
      set(Calendar.DAY_OF_MONTH, day)
      set(Calendar.HOUR_OF_DAY, hour)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis

  @Test
  fun computeEmptyPacksReturnsZerosAndSevenEmptyDays() {
    val sunday = localTime(2026, Calendar.MARCH, 15, 14)
    val snap = WidgetStats.compute(emptyList(), nowMs = sunday)

    assertEquals(0, snap.totalStickers)
    assertEquals(0, snap.totalPacks)
    assertEquals(0, snap.totalCapacity)
    assertEquals(0, snap.animatedCount)
    assertEquals(0, snap.staticCount)
    assertEquals(0, snap.syncedPacks)
    assertEquals(0, snap.pendingPacks)
    assertEquals(7, snap.dailyActivity.size)
    assertEquals(listOf("M", "D", "M", "D", "F", "S", "S"), snap.dailyActivity.map { it.label })
    assertTrue(snap.dailyActivity.all { it.count == 0 })
    assertTrue(snap.topPacks.isEmpty())
  }

  @Test
  fun computeCountsMixedAnimatedStaticSyncedPendingAndIgnoresPlaceholders() {
    val now = localTime(2026, Calendar.MARCH, 15, 14)
    val packs = listOf(
      pack(
        id = "p_static_1",
        name = "Memes",
        animated = false,
        synced = true,
        entry("s1", now),
        entry("s2", now),
        entry("ph1", now, placeholder = true)
      ),
      pack(
        id = "p_anim_1",
        name = "Clips",
        animated = true,
        synced = false,
        entry("a1", now),
        entry("a2", now),
        entry("a3", now)
      ),
      pack(
        id = "p_static_2",
        name = "Neu",
        animated = false,
        synced = false,
        entry("ph2", now, placeholder = true)
      )
    )

    val snap = WidgetStats.compute(packs, nowMs = now)

    assertEquals(5, snap.totalStickers)
    assertEquals(3, snap.totalPacks)
    assertEquals(90, snap.totalCapacity)
    assertEquals(3, snap.animatedCount)
    assertEquals(2, snap.staticCount)
    assertEquals(1, snap.syncedPacks)
    assertEquals(2, snap.pendingPacks)
  }

  @Test
  fun computeBuildsSevenDayActivityWindowInGermanWeekdayOrder() {
    // 2026-03-15 is a Sunday -> 7-day window is Mon 09 .. Sun 15 (M, D, M, D, F, S, S)
    val now = localTime(2026, Calendar.MARCH, 15, 16)
    val packs = listOf(
      pack(
        id = "p1",
        stickers = arrayOf(
          entry("too_old", localTime(2026, Calendar.MARCH, 8, 23)),
          entry("mon_1", localTime(2026, Calendar.MARCH, 9, 0)),
          entry("wed_1", localTime(2026, Calendar.MARCH, 11, 10)),
          entry("wed_2", localTime(2026, Calendar.MARCH, 11, 19)),
          entry("sat_1", localTime(2026, Calendar.MARCH, 14, 12)),
          entry("sun_1", localTime(2026, Calendar.MARCH, 15, 9)),
          entry("sun_2", localTime(2026, Calendar.MARCH, 15, 22)),
          entry("sun_ph", localTime(2026, Calendar.MARCH, 15, 11), placeholder = true),
          entry("future", localTime(2026, Calendar.MARCH, 16, 1))
        )
      )
    )

    val snap = WidgetStats.compute(packs, nowMs = now)

    assertEquals(listOf("M", "D", "M", "D", "F", "S", "S"), snap.dailyActivity.map { it.label })
    assertEquals(listOf(1, 0, 2, 0, 0, 1, 2), snap.dailyActivity.map { it.count })
  }

  @Test
  fun computeReturnsTopThreePacksSortedByRealStickerCountDescending() {
    val now = localTime(2026, Calendar.MARCH, 15, 12)
    val packs = listOf(
      pack("p1", "Eins", animated = false, synced = true, entry("s1", now)),
      pack(
        "p2",
        "Vier",
        animated = true,
        synced = true,
        entry("a1", now),
        entry("a2", now),
        entry("a3", now),
        entry("a4", now)
      ),
      pack(
        "p3",
        "Platzhalter",
        animated = false,
        synced = false,
        entry("ph1", now, placeholder = true),
        entry("ph2", now, placeholder = true),
        entry("ph3", now, placeholder = true)
      ),
      pack("p4", "Zwei", animated = false, synced = false, entry("b1", now), entry("b2", now)),
      pack("p5", "Drei", animated = true, synced = false, entry("c1", now), entry("c2", now), entry("c3", now))
    )

    val snap = WidgetStats.compute(packs, nowMs = now)

    assertEquals(3, snap.topPacks.size)
    assertEquals(listOf("p2", "p5", "p4"), snap.topPacks.map { it.id })
    assertEquals(listOf(4, 3, 2), snap.topPacks.map { it.count })
    assertEquals(PackFillSummary("p2", "Vier", 4, 30, animated = true, synced = true), snap.topPacks[0])
    assertEquals(PackFillSummary("p5", "Drei", 3, 30, animated = true, synced = false), snap.topPacks[1])
    assertEquals(PackFillSummary("p4", "Zwei", 2, 30, animated = false, synced = false), snap.topPacks[2])
  }

  @Test
  fun sizeClassCoversAllSixWidgetSizes() {
    assertEquals(WidgetSizeClass.COMPACT_1X1, WidgetStats.sizeClass(60, 60))
    assertEquals(WidgetSizeClass.COMPACT_1X1, WidgetStats.sizeClass(109, 109))
    assertEquals(WidgetSizeClass.WIDE_2X1, WidgetStats.sizeClass(110, 60))
    assertEquals(WidgetSizeClass.WIDE_2X1, WidgetStats.sizeClass(219, 109))
    assertEquals(WidgetSizeClass.SQUARE_2X2, WidgetStats.sizeClass(110, 110))
    assertEquals(WidgetSizeClass.SQUARE_2X2, WidgetStats.sizeClass(219, 250))
    assertEquals(WidgetSizeClass.STRIP_4X1, WidgetStats.sizeClass(220, 60))
    assertEquals(WidgetSizeClass.STRIP_4X1, WidgetStats.sizeClass(320, 109))
    assertEquals(WidgetSizeClass.MEDIUM_4X2, WidgetStats.sizeClass(220, 110))
    assertEquals(WidgetSizeClass.MEDIUM_4X2, WidgetStats.sizeClass(320, 199))
    assertEquals(WidgetSizeClass.LARGE_4X3, WidgetStats.sizeClass(220, 200))
    assertEquals(WidgetSizeClass.LARGE_4X3, WidgetStats.sizeClass(360, 300))
  }
}
