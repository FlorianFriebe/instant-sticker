package com.frieb.wasticker.render

/**
 * "Trimmen → Frames": single frames taken out or shown twice as long. Edits name a frame by
 * its start time (ms in the source, as the frame strip lists it); a frame matches every edit
 * time inside it, so the edits still apply when the preview reads fewer, longer frames.
 */
class FrameEdits(
  val drops: Set<Long> = emptySet(),
  val holds: Set<Long> = emptySet(),
) {
  val isEmpty: Boolean get() = drops.isEmpty() && holds.isEmpty()

  /** Result of [apply]: the frames to keep (holds doubled) and the dropped ones, to recycle. */
  class Applied<T>(val kept: List<Pair<T, Int>>, val dropped: List<T>)

  /**
   * Applies the edits to [frames] read from [startMs] on (each with its duration). Never drops
   * every frame: if all would go, nothing is dropped.
   */
  fun <T> apply(frames: List<Pair<T, Int>>, startMs: Long): Applied<T> {
    if (isEmpty || frames.isEmpty()) return Applied(frames, emptyList())
    val kept = ArrayList<Pair<T, Int>>(frames.size)
    val dropped = ArrayList<T>()
    var at = startMs
    for ((frame, duration) in frames) {
      val end = at + duration.coerceAtLeast(1)
      val inside = { t: Long -> t in at until end }
      when {
        drops.any(inside) -> dropped.add(frame)
        holds.any(inside) -> kept.add(frame to duration * 2)
        else -> kept.add(frame to duration)
      }
      at = end
    }
    if (kept.isEmpty()) return Applied(frames, emptyList())
    return Applied(kept, dropped)
  }
}
