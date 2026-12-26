package com.frieb.wasticker.packs

/** Identifier and name of the pack that saving a sticker makes by itself when none has room. */
internal object QuickPacks {
  /**
   * Built from the time [now], so no earlier pack ever had it: a deleted one may still wait in the
   * trash, in Drive or in WhatsApp under its own identifier. [taken] covers two in one millisecond.
   */
  fun id(animated: Boolean, now: Long, taken: (String) -> Boolean): String {
    val base = "pack_${if (animated) "gif" else "img"}_$now"
    return generateSequence(1) { it + 1 }
      .map { if (it == 1) base else "${base}_$it" }
      .first { !taken(it) }
  }

  /** "Schnell-GIFs", "Schnell-GIFs #2" …: the first name not in [taken]. */
  fun name(animated: Boolean, taken: Set<String>): String {
    val base = if (animated) "Schnell-GIFs" else "Schnell-Sticker"
    return generateSequence(1) { it + 1 }
      .map { if (it == 1) base else "$base #$it" }
      .first { it !in taken }
  }
}
