package com.frieb.wasticker.bridge

/**
 * Tells whether two sticker requests make the same sticker: the options JS sends, without the
 * parts that only say where it goes (pack, emojis, the sticker it replaces). Keys are sorted at
 * every level, so the order JS sent them in does not matter. Pure Kotlin, covered by JUnit.
 */
internal object StickerJobKey {

  /** Options that only decide where the sticker is saved, not how it looks. */
  private val PLACE_KEYS = setOf("emojis", "targetPackIdentifier", "replaceFileName")

  fun of(options: Map<String, Any?>): String =
    canonical(options.filterKeys { it !in PLACE_KEYS })

  private fun canonical(value: Any?): String = when (value) {
    null -> "null"
    is Map<*, *> ->
      value.entries
        .sortedBy { it.key.toString() }
        .joinToString(",", "{", "}") { "${quote(it.key.toString())}:${canonical(it.value)}" }
    is List<*> -> value.joinToString(",", "[", "]") { canonical(it) }
    is String -> quote(value)
    // JS numbers arrive as Double; 3 and 3.0 are the same value.
    is Number -> value.toDouble().toString()
    else -> value.toString()
  }

  private fun quote(s: String): String = "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"") + "\""
}
