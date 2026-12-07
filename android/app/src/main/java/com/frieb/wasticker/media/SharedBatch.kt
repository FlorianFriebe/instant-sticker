package com.frieb.wasticker.media

/** Rules for several media shared to the app at once. */
internal object SharedBatch {

  /** At most this many are taken; the inbox keeps 25 items. */
  const val MAX_ITEMS = 20

  /** Drops duplicates and keeps the first [MAX_ITEMS], in the shared order. */
  fun <T> limit(items: List<T>): List<T> = items.distinct().take(MAX_ITEMS)
}
