package com.frieb.wasticker.widgets

import org.junit.Assert.assertEquals
import org.junit.Test

/** Unit tests for the widget animation decisions: rolling numbers, grid shift variants, deck streams. */
class WidgetMotionTest {

  private fun snapshot(total: Int, streak: Int, week: Int) = WidgetStats.Snapshot(
    totalStickers = total,
    totalPacks = 1,
    totalCapacity = 30,
    animatedCount = 0,
    staticCount = total,
    syncedPacks = 0,
    pendingPacks = 1,
    dailyActivity = emptyList(),
    topPacks = emptyList(),
    weekCount = week,
    streakDays = streak
  )

  @Test
  fun rollPagesShowTotalStreakAndWeek() {
    val pages = WidgetMotion.rollPages(snapshot(total = 128, streak = 12, week = 23))
    assertEquals(
      listOf(RollPage("128", "Sticker"), RollPage("12", "Tage Serie"), RollPage("+23", "diese Woche")),
      pages
    )
  }

  @Test
  fun oneDayStreakIsSingular() {
    assertEquals("Tag Serie", WidgetMotion.rollPages(snapshot(5, 1, 0))[1].label)
  }

  @Test
  fun bigNumbersGetShort() {
    assertEquals("9999", WidgetMotion.shortNumber(9999))
    assertEquals("10k", WidgetMotion.shortNumber(10_400))
    assertEquals("0", WidgetMotion.shortNumber(-3))
  }

  @Test
  fun firstStickerKeepsTheVariant() {
    assertEquals(RecentShift("a", 0), WidgetMotion.nextShift(RecentShift(null, 0), "a"))
  }

  @Test
  fun sameNewestStickerKeepsTheVariant() {
    val shift = RecentShift("a", 1)
    assertEquals(shift, WidgetMotion.nextShift(shift, "a"))
  }

  @Test
  fun newStickerSwitchesTheVariantSoTheLauncherInflatesAndAnimates() {
    assertEquals(RecentShift("b", 1), WidgetMotion.nextShift(RecentShift("a", 0), "b"))
    assertEquals(RecentShift("c", 0), WidgetMotion.nextShift(RecentShift("b", 1), "c"))
  }

  @Test
  fun noStickersLeaveTheShiftAlone() {
    val shift = RecentShift("a", 1)
    assertEquals(shift, WidgetMotion.nextShift(shift, null))
  }

  @Test
  fun deckStreamMatchesTheWidgetShape() {
    assertEquals(DeckFlow.STRIP, WidgetMotion.deckFlowFor(320, 70))
    assertEquals(DeckFlow.MEDIUM, WidgetMotion.deckFlowFor(320, 150))
    assertEquals(DeckFlow.WIDE, WidgetMotion.deckFlowFor(230, 150))
    assertEquals(DeckFlow.LARGE, WidgetMotion.deckFlowFor(320, 300))
  }
}
