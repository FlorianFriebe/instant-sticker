package com.frieb.wasticker.packs

import org.json.JSONArray
import org.json.JSONObject

/**
 * "Mülleimer": one deleted pack or sticker as stored in its trash folder (entry.json).
 * Pure JSON and the 30-day rule, so it is unit tested; the files live in [PackTrash].
 */
data class TrashEntry(
  /** Folder name inside the trash. */
  val id: String,
  val kind: Kind,
  /** The pack the item was in (for a pack: its own identifier). */
  val packId: String,
  val packName: String,
  val animated: Boolean,
  val deletedAt: Long,
  /** Sticker only: its file name and emojis. */
  val fileName: String? = null,
  val emojis: List<String> = emptyList(),
  /** Pack only: number of real stickers, for the list. */
  val stickerCount: Int = 0,
  val soundFile: String? = null,
  /** Sticker only: the words on it. */
  val text: String? = null,
) {
  enum class Kind { PACK, STICKER }

  fun toJson(): String = JSONObject().apply {
    put("id", id)
    put("kind", if (kind == Kind.PACK) "pack" else "sticker")
    put("packId", packId)
    put("packName", packName)
    put("animated", animated)
    put("deletedAt", deletedAt)
    if (fileName != null) put("fileName", fileName)
    put("emojis", JSONArray().apply { emojis.forEach { put(it) } })
    put("stickerCount", stickerCount)
    soundFile?.let { put("soundFile", it) }
    text?.let { put("text", it) }
  }.toString()

  /** Whole days left before it is deleted for good (0 = today). */
  fun daysLeft(now: Long): Int = maxOf(0, ((deletedAt + KEEP_MS - now) / DAY_MS).toInt())

  fun expired(now: Long): Boolean = now - deletedAt >= KEEP_MS

  companion object {
    const val KEEP_DAYS = 30
    private const val DAY_MS = 24L * 60 * 60 * 1000
    const val KEEP_MS = KEEP_DAYS * DAY_MS

    fun parse(json: String): TrashEntry? = runCatching {
      val o = JSONObject(json)
      val em = o.optJSONArray("emojis") ?: JSONArray()
      TrashEntry(
        id = o.getString("id"),
        kind = if (o.optString("kind") == "pack") Kind.PACK else Kind.STICKER,
        packId = o.getString("packId"),
        packName = o.optString("packName", ""),
        animated = o.optBoolean("animated", false),
        deletedAt = o.optLong("deletedAt", 0L),
        fileName = o.optString("fileName", "").ifEmpty { null },
        emojis = (0 until em.length()).map { em.optString(it) }.filter { it.isNotBlank() },
        stickerCount = o.optInt("stickerCount", 0),
        soundFile = o.optString("soundFile", "").takeIf { StickerSoundRules.isValidName(it) },
        text = o.optString("text", "").ifBlank { null },
      )
    }.getOrNull()
  }
}
