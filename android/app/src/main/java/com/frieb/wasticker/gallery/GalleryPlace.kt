/** Where the gallery stood when it left the screen, so it comes back at the same picture after the editor. */
package com.frieb.wasticker.gallery

/** First visible picture ([itemId] at [index]) and how far its row was scrolled ([offsetPx], 0 or less). */
data class GalleryPlace(
  val query: GalleryQuery,
  val itemId: String,
  val index: Int,
  val offsetPx: Int,
  val columns: Int,
  /** Pictures loaded back then: the first page has to reach at least this far. */
  val loadedCount: Int,
) {
  /**
   * Index and offset to scroll to in the freshly loaded [ids]. The picture may have moved (new ones
   * came in on top) or be gone; another column count only keeps the picture, not the exact offset.
   */
  fun resolve(
    ids: List<String>,
    currentColumns: Int,
  ): Pair<Int, Int> {
    if (ids.isEmpty() || (index == 0 && offsetPx == 0)) return 0 to 0
    val found = ids.indexOf(itemId)
    val target = if (found >= 0) found else index.coerceAtMost(ids.size - 1)
    return target to (if (currentColumns == columns) offsetPx else 0)
  }
}
