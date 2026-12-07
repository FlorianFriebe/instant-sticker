package com.frieb.wasticker.packs

/**
 * "Dein Name" from the settings: the creator name WhatsApp shows under every pack.
 * Saved by JS as app value [KEY]; when empty, each pack keeps its stored publisher.
 */
object PackPublisher {
  /** Same key as PUBLISHER_KEY in src/components/Settings/publisherName.ts. */
  const val KEY = "packs.publisher"

  /** WhatsApp rejects packs whose publisher is longer than this. */
  const val MAX_LENGTH = 128

  /** The name to send to WhatsApp: the saved name when set, else the pack's own. */
  fun resolve(
    saved: String?,
    stored: String,
  ): String {
    val name = saved?.trim().orEmpty().take(MAX_LENGTH)
    return name.ifEmpty { stored }
  }
}
