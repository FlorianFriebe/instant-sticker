package com.frieb.wasticker.widgets

import android.graphics.Bitmap
import android.graphics.Color
import com.frieb.wasticker.packs.StickerPackStore
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.util.Calendar

/** Unit tests for widget statistics, showcase selection, charts, card backgrounds, and size-class logic. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class WidgetStatsTest {

  private val samplePalette = ChartPalette(
    track = Color.parseColor("#E6E6E6"),
    accent = Color.parseColor("#FF6117"),
    secondary = Color.parseColor("#FF9A68"),
    textPrimary = Color.parseColor("#1D1D1D"),
    textSecondary = Color.parseColor("#575757")
  )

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

  private fun hasNonTransparentPixel(bitmap: Bitmap): Boolean {
    for (y in 0 until bitmap.height step 2) {
      for (x in 0 until bitmap.width step 2) {
        if (Color.alpha(bitmap.getPixel(x, y)) > 0) return true
      }
    }
    return false
  }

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
    assertEquals(0, snap.todayCount)
    assertEquals(0, snap.weekCount)
    assertEquals(0, snap.streakDays)
    assertEquals(0, snap.animatedPercent)
    assertEquals(7, snap.dailyActivity.size)
    assertEquals(listOf("Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"), snap.dailyActivity.map { it.label })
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
    assertEquals(5, snap.todayCount)
    assertEquals(5, snap.weekCount)
    assertEquals(1, snap.streakDays)
    assertEquals(60, snap.animatedPercent)
  }

  @Test
  fun computeBuildsSevenDayActivityWindowInGermanWeekdayOrder() {
    // 2026-03-15 is a Sunday -> 7-day window is Mon 09 .. Sun 15 (Mo..So)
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

    assertEquals(listOf("Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"), snap.dailyActivity.map { it.label })
    assertEquals(listOf(1, 0, 2, 0, 0, 1, 2), snap.dailyActivity.map { it.count })
    assertEquals(2, snap.todayCount)
    assertEquals(6, snap.weekCount)
    assertEquals(2, snap.streakDays)
  }

  @Test
  fun computeStreakHandlesConsecutiveYesterdayContinuationAndBrokenStreak() {
    val now = localTime(2026, Calendar.MARCH, 15, 15)

    // 4 consecutive days ending today (12, 13, 14, 15)
    val activeToday = WidgetStats.compute(
      listOf(
        pack(
          "p1",
          stickers = arrayOf(
            entry("d10", localTime(2026, Calendar.MARCH, 10, 12)),
            entry("d12", localTime(2026, Calendar.MARCH, 12, 12)),
            entry("d13", localTime(2026, Calendar.MARCH, 13, 8)),
            entry("d14", localTime(2026, Calendar.MARCH, 14, 21)),
            entry("d15", localTime(2026, Calendar.MARCH, 15, 9))
          )
        )
      ),
      nowMs = now
    )
    assertEquals(4, activeToday.streakDays)
    assertEquals(1, activeToday.todayCount)
    assertEquals(5, activeToday.weekCount)

    // Today is 0, but yesterday + 2 days before had stickers -> streak of 3
    val yesterdayContinuation = WidgetStats.compute(
      listOf(
        pack(
          "p1",
          stickers = arrayOf(
            entry("d12", localTime(2026, Calendar.MARCH, 12, 10)),
            entry("d13", localTime(2026, Calendar.MARCH, 13, 14)),
            entry("d14", localTime(2026, Calendar.MARCH, 14, 18))
          )
        )
      ),
      nowMs = now
    )
    assertEquals(3, yesterdayContinuation.streakDays)
    assertEquals(0, yesterdayContinuation.todayCount)
    assertEquals(3, yesterdayContinuation.weekCount)

    // Neither today nor yesterday has stickers -> broken streak (0)
    val broken = WidgetStats.compute(
      listOf(
        pack(
          "p1",
          stickers = arrayOf(
            entry("d12", localTime(2026, Calendar.MARCH, 12, 10)),
            entry("d13", localTime(2026, Calendar.MARCH, 13, 14)),
            entry("ph_today", localTime(2026, Calendar.MARCH, 15, 10), placeholder = true)
          )
        )
      ),
      nowMs = now
    )
    assertEquals(0, broken.streakDays)
    assertEquals(0, broken.todayCount)
  }

  @Test
  fun computeAnimatedPercentRoundsCleanlyAcrossEdgeCases() {
    val now = localTime(2026, Calendar.MARCH, 15, 12)
    val allAnimated = WidgetStats.compute(
      listOf(pack("a", animated = true, stickers = arrayOf(entry("a1", now)))),
      nowMs = now
    )
    assertEquals(100, allAnimated.animatedPercent)

    val oneOfThree = WidgetStats.compute(
      listOf(
        pack("a", animated = true, stickers = arrayOf(entry("a1", now))),
        pack("s", animated = false, stickers = arrayOf(entry("s1", now), entry("s2", now)))
      ),
      nowMs = now
    )
    assertEquals(33, oneOfThree.animatedPercent)

    val twoOfThree = WidgetStats.compute(
      listOf(
        pack("a", animated = true, stickers = arrayOf(entry("a1", now), entry("a2", now))),
        pack("s", animated = false, stickers = arrayOf(entry("s1", now)))
      ),
      nowMs = now
    )
    assertEquals(67, twoOfThree.animatedPercent)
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
  fun selectShowcaseStickersAndLabelsCoverAllPacksAndSingleModes() {
    val packs = listOf(
      pack(
        "p1",
        "Memes",
        stickers = arrayOf(
          entry("m1.webp", 100L),
          entry("m2.webp", 400L),
          entry("ph.webp", 999L, placeholder = true)
        )
      ),
      pack(
        "p2",
        "Katzen",
        stickers = arrayOf(
          entry("k1.webp", 300L),
          entry("k2.webp", 500L)
        )
      ),
      pack(
        "p3",
        "Reaktionen",
        stickers = arrayOf(
          entry("r1.webp", 200L)
        )
      )
    )

    // ALL mode returns newest real stickers across all packs
    val allConfig = com.frieb.wasticker.widgets.Config(showcaseMode = ShowcaseMode.ALL)
    val allStickers = WidgetStats.selectShowcaseStickers(packs, allConfig, maxCount = 3)
    assertEquals(listOf("k2.webp", "m2.webp", "k1.webp"), allStickers.map { it.second.fileName })
    assertEquals("Alle Sticker", WidgetStats.showcaseLabel(packs, allConfig))

    // PACKS mode with single pack
    val onePackConfig = com.frieb.wasticker.widgets.Config(
      showcaseMode = ShowcaseMode.PACKS,
      packIds = setOf("p1")
    )
    val onePackStickers = WidgetStats.selectShowcaseStickers(packs, onePackConfig)
    assertEquals(listOf("m2.webp", "m1.webp"), onePackStickers.map { it.second.fileName })
    assertEquals("Memes", WidgetStats.showcaseLabel(packs, onePackConfig))

    // PACKS mode with multiple packs
    val multiPackConfig = com.frieb.wasticker.widgets.Config(
      showcaseMode = ShowcaseMode.PACKS,
      packIds = setOf("p1", "p3")
    )
    val multiPackStickers = WidgetStats.selectShowcaseStickers(packs, multiPackConfig)
    assertEquals(listOf("m2.webp", "r1.webp", "m1.webp"), multiPackStickers.map { it.second.fileName })
    assertEquals("2 Packs", WidgetStats.showcaseLabel(packs, multiPackConfig))

    // PACKS mode with empty or unknown packIds falls back to all packs
    val emptyPacksConfig = com.frieb.wasticker.widgets.Config(
      showcaseMode = ShowcaseMode.PACKS,
      packIds = emptySet()
    )
    assertEquals(5, WidgetStats.selectShowcaseStickers(packs, emptyPacksConfig).size)
    assertEquals("Alle Sticker", WidgetStats.showcaseLabel(packs, emptyPacksConfig))

    val missingPacksConfig = com.frieb.wasticker.widgets.Config(
      showcaseMode = ShowcaseMode.PACKS,
      packIds = setOf("does_not_exist")
    )
    assertEquals(5, WidgetStats.selectShowcaseStickers(packs, missingPacksConfig).size)
    assertEquals("Alle Sticker", WidgetStats.showcaseLabel(packs, missingPacksConfig))

    // SINGLE mode found
    val singleFoundConfig = com.frieb.wasticker.widgets.Config(
      showcaseMode = ShowcaseMode.SINGLE,
      singlePackId = "p1",
      singleFileName = "m1.webp"
    )
    val singleFound = WidgetStats.selectShowcaseStickers(packs, singleFoundConfig)
    assertEquals(1, singleFound.size)
    assertEquals("p1", singleFound.first().first)
    assertEquals("m1.webp", singleFound.first().second.fileName)
    assertEquals("Memes", WidgetStats.showcaseLabel(packs, singleFoundConfig))

    // SINGLE mode missing falls back to newest real sticker
    val singleMissingConfig = com.frieb.wasticker.widgets.Config(
      showcaseMode = ShowcaseMode.SINGLE,
      singlePackId = "p1",
      singleFileName = "deleted.webp"
    )
    val singleMissing = WidgetStats.selectShowcaseStickers(packs, singleMissingConfig)
    assertEquals(1, singleMissing.size)
    assertEquals("p2", singleMissing.first().first)
    assertEquals("k2.webp", singleMissing.first().second.fileName)
    assertEquals("Sticker", WidgetStats.showcaseLabel(packs, singleMissingConfig))
  }

  @Test
  fun widgetChartsRenderValidBitmapsForDataAndZeroEdgeCases() {
    val now = localTime(2026, Calendar.MARCH, 15, 14)
    val emptySnap = WidgetStats.compute(emptyList(), nowMs = now)
    val populatedSnap = WidgetStats.compute(
      listOf(
        pack("p1", "Memes", animated = false, synced = true, entry("s1", now), entry("s2", now)),
        pack("p2", "GIFs", animated = true, synced = false, entry("a1", now))
      ),
      nowMs = now
    )

    val donutFull = WidgetCharts.renderDonutRing(populatedSnap, 220, 220, samplePalette)
    assertEquals(220, donutFull.width)
    assertEquals(220, donutFull.height)
    assertTrue(hasNonTransparentPixel(donutFull))

    val donutZero = WidgetCharts.renderDonutRing(emptySnap, 180, 180, samplePalette)
    assertEquals(180, donutZero.width)
    assertTrue(hasNonTransparentPixel(donutZero))

    val barsFull = WidgetCharts.renderActivityBars(populatedSnap.dailyActivity, 320, 140, samplePalette)
    assertEquals(320, barsFull.width)
    assertEquals(140, barsFull.height)
    assertTrue(hasNonTransparentPixel(barsFull))

    val barsEmpty = WidgetCharts.renderActivityBars(emptyList(), 200, 100, samplePalette)
    assertEquals(200, barsEmpty.width)
    assertFalse(hasNonTransparentPixel(barsEmpty))

    val packsFull = WidgetCharts.renderPackBars(populatedSnap.topPacks, 320, 160, samplePalette)
    assertEquals(320, packsFull.width)
    assertTrue(hasNonTransparentPixel(packsFull))

    val packsEmpty = WidgetCharts.renderPackBars(emptyList(), 200, 100, samplePalette)
    assertFalse(hasNonTransparentPixel(packsEmpty))

    val splitMixed = WidgetCharts.renderSplitBar(4, 6, 300, 72, samplePalette)
    assertEquals(300, splitMixed.width)
    assertEquals(72, splitMixed.height)
    assertTrue(hasNonTransparentPixel(splitMixed))

    val splitZero = WidgetCharts.renderSplitBar(0, 0, 300, 72, samplePalette)
    assertEquals(300, splitZero.width)
    assertTrue(hasNonTransparentPixel(splitZero))

    val splitOnlyAnim = WidgetCharts.renderSplitBar(5, 0, 300, 72, samplePalette)
    assertTrue(hasNonTransparentPixel(splitOnlyAnim))
  }

  @Test
  fun widgetBackgroundRenderCardCoversThemesCornersAndOpacity() {
    for (theme in WidgetTheme.entries) {
      val cfg = com.frieb.wasticker.widgets.Config(theme = theme, opacity = WidgetOpacity.SOLID)
      val bmp = WidgetBackground.renderCard(
        widthPx = 240,
        heightPx = 140,
        density = 2f,
        config = cfg,
        isNight = false
      )
      assertEquals(240, bmp.width)
      assertEquals(140, bmp.height)
      if (theme == WidgetTheme.TRANSPARENT) {
        assertFalse("TRANSPARENT theme must be fully clear", hasNonTransparentPixel(bmp))
      } else {
        assertTrue("Theme $theme should draw visible pixels", hasNonTransparentPixel(bmp))
      }
    }

    for (corner in WidgetCorner.entries) {
      val cfg = com.frieb.wasticker.widgets.Config(theme = WidgetTheme.ACCENT, corner = corner)
      val bmp = WidgetBackground.renderCard(200, 120, 2f, cfg, isNight = false)
      assertTrue(hasNonTransparentPixel(bmp))
    }

    val clearCfg = com.frieb.wasticker.widgets.Config(
      theme = WidgetTheme.DARK,
      opacity = WidgetOpacity.CLEAR
    )
    val clearBmp = WidgetBackground.renderCard(200, 120, 2f, clearCfg, isNight = true)
    assertFalse("CLEAR opacity (0%) must be fully transparent", hasNonTransparentPixel(clearBmp))

    val customCfg = com.frieb.wasticker.widgets.Config(
      theme = WidgetTheme.ACCENT,
      customAccentHex = "#00B880",
      cornerRadiusDp = 0,
      opacityPercent = 40
    )
    val customBmp = WidgetBackground.renderCard(
      widthPx = 240,
      heightPx = 140,
      density = 2f,
      config = customCfg,
      isNight = true
    )
    val center = customBmp.getPixel(120, 70)
    assertEquals(102, Color.alpha(center))
    assertEquals(0, Color.red(center))
    assertTrue(Color.green(center) in 183..185)
    assertTrue(Color.blue(center) in 127..129)
    assertEquals(center, customBmp.getPixel(0, 0))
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
