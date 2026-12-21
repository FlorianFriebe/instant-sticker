package com.frieb.wasticker.widgets

import kotlin.math.abs
import kotlin.math.ln

/**
 * Pure decisions behind the widget animations: which numbers the statistics carousel rolls
 * through, when the recent grid moves its stickers one place on, and which particle stream fits
 * the quick action deck's shape.
 */
data class RollPage(val value: String, val label: String)

/** Newest sticker the recent widget showed and which of its two shift layouts is live (0 or 1). */
data class RecentShift(val head: String?, val variant: Int)

/** Particle streams for the quick action deck, by the width-to-height ratio each one is drawn for. */
enum class DeckFlow(val aspect: Float) { STRIP(4.5f), MEDIUM(2.1f), WIDE(1.5f), LARGE(1.05f) }

object WidgetMotion {
  /** The three big numbers of the statistics carousel; the pack ring follows as fourth page. */
  fun rollPages(snapshot: WidgetStats.Snapshot): List<RollPage> = listOf(
    RollPage(shortNumber(snapshot.totalStickers), "Sticker"),
    RollPage(shortNumber(snapshot.streakDays), if (snapshot.streakDays == 1) "Tag Serie" else "Tage Serie"),
    RollPage("+" + shortNumber(snapshot.weekCount), "diese Woche")
  )

  /** Keeps big numbers short enough for a small widget: 9999, then 10k, 125k. */
  fun shortNumber(value: Int): String = when {
    value < 10_000 -> value.coerceAtLeast(0).toString()
    else -> "${value / 1000}k"
  }

  /**
   * Picks the recent widget's layout variant. A new newest sticker switches to the other variant:
   * the launcher then inflates it afresh and its layout animation moves every sticker one place on.
   * Without a change the variant stays, so the launcher only re-applies and nothing moves.
   */
  fun nextShift(previous: RecentShift, newestKey: String?): RecentShift = when {
    newestKey == null -> previous
    previous.head == null -> RecentShift(newestKey, previous.variant)
    previous.head == newestKey -> previous
    else -> RecentShift(newestKey, 1 - previous.variant.coerceIn(0, 1))
  }

  /**
   * Particle stream whose shape is closest to the deck's, so particles stay round and end in the
   * magnet (the stream is stretched to the widget).
   */
  fun deckFlowFor(widthDp: Int, heightDp: Int): DeckFlow {
    val aspect = widthDp.coerceAtLeast(1).toFloat() / heightDp.coerceAtLeast(1)
    return DeckFlow.entries.minBy { abs(ln(it.aspect / aspect)) }
  }
}
