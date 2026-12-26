package com.frieb.wasticker.capture

/** Pure rules of the Sticker-Magnet scan: which gallery rows are new captures, and what happens after a failure. */
class MagnetScan(private val maxAttempts: Int = MAX_ATTEMPTS) {

  /** One row of the gallery query. */
  data class Row(
    val id: Long,
    val name: String,
    val relPath: String,
    val mimeType: String,
    val isVideo: Boolean
  )

  private val done = HashSet<Long>()
  private val attempts = HashMap<Long, Int>()

  /** Every capture not handled yet, oldest first, from [newestFirst] (the order of the query). */
  fun fresh(newestFirst: Sequence<Row>): List<Row> {
    val unseen = newestFirst.filter { it.id !in done }.take(MAX_ROWS).toList()
    val (captures, others) = unseen.partition { isCapture(it.relPath, it.name) }
    others.forEach { done.add(it.id) }
    return captures.asReversed()
  }

  /** The capture is safe (inbox or pack) or not wanted by the rules: never look at it again. */
  fun finished(id: Long) {
    done.add(id)
    attempts.remove(id)
  }

  /** The capture could not be kept. True = try again with the next scan; false = given up. */
  fun failed(id: Long): Boolean {
    val count = (attempts[id] ?: 0) + 1
    if (count >= maxAttempts) {
      finished(id)
      return false
    }
    attempts[id] = count
    return true
  }

  companion object {
    const val MAX_ATTEMPTS = 3

    /** Most new rows looked at in one scan; more than anyone takes at once. */
    const val MAX_ROWS = 100

    private val MARKERS = listOf(
      "screenshot",
      "screen recording",
      "screen_recording",
      "screenrecord",
      "screencast",
      "bildschirmaufnahme"
    )

    /** Screenshots and screen recordings by folder or file name; camera photos never match. */
    fun isCapture(relPath: String, name: String): Boolean {
      val combined = "$relPath/$name".lowercase()
      return MARKERS.any { it in combined }
    }
  }
}
