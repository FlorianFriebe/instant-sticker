package com.frieb.wasticker.packs.sync

import org.json.JSONObject
import java.security.MessageDigest

/**
 * Google-Drive-Sync: the small JSON files of the sync. [Drive] is "index.json" in the hidden
 * app folder of the person's Drive (one entry per pack: fingerprint and Drive file id, or a
 * tombstone); [Base] is the state after the last sync on this device. Plus [fingerprint],
 * which identifies a pack's content the same way on every device. No file or network access.
 */
object SyncIndex {
  const val FORMAT = 1

  data class Entry(val fingerprint: String?, val fileId: String?, val name: String)

  data class Drive(val packs: Map<String, Entry>) {
    fun remote(): Map<String, SyncPlan.Remote> = packs.mapValues { SyncPlan.Remote(it.value.fingerprint) }
  }

  data class Base(val account: String?, val packs: Map<String, String>, val lastSync: Long)

  fun parseDrive(json: String?): Drive {
    val root = json?.let { runCatching { JSONObject(it) }.getOrNull() } ?: return Drive(emptyMap())
    if (root.optInt("format", 0) >
      FORMAT
    ) {
      throw IllegalStateException("Bitte die App aktualisieren, der Sync ist neuer.")
    }
    val obj = root.optJSONObject("packs") ?: return Drive(emptyMap())
    val packs = LinkedHashMap<String, Entry>()
    obj.keys().forEach { id ->
      val e = obj.optJSONObject(id) ?: return@forEach
      val deleted = e.optBoolean("deleted", false)
      packs[id] = Entry(
        fingerprint = if (deleted) null else e.optString("fp", "").ifEmpty { null },
        fileId = if (deleted) null else e.optString("file", "").ifEmpty { null },
        name = e.optString("name", ""),
      )
    }
    return Drive(packs)
  }

  fun serializeDrive(d: Drive): String {
    val packs = JSONObject()
    d.packs.forEach { (id, e) ->
      packs.put(
        id,
        JSONObject().apply {
          put("name", e.name)
          if (e.fingerprint == null) {
            put("deleted", true)
          } else {
            put("fp", e.fingerprint)
            if (e.fileId != null) put("file", e.fileId)
          }
        },
      )
    }
    return JSONObject().put("format", FORMAT).put("packs", packs).toString()
  }

  fun parseBase(json: String?): Base {
    val root = json?.let { runCatching { JSONObject(it) }.getOrNull() } ?: return Base(null, emptyMap(), 0L)
    val obj = root.optJSONObject("packs")
    val packs = HashMap<String, String>()
    obj?.keys()?.forEach { id -> obj.optString(id, "").takeIf { it.isNotEmpty() }?.let { packs[id] = it } }
    val account = root.optString("account", "").ifEmpty { null }
    return Base(account, packs, root.optLong("lastSync", 0L))
  }

  fun serializeBase(b: Base): String {
    val packs = JSONObject()
    b.packs.forEach { (id, fp) -> packs.put(id, fp) }
    return JSONObject().apply {
      if (b.account != null) put("account", b.account)
      put("lastSync", b.lastSync)
      put("packs", packs)
    }.toString()
  }

  /** One sticker for [fingerprint]: its file bytes and emojis, in pack order. */
  class Sticker(val bytes: ByteArray, val emojis: List<String>, val sound: ByteArray? = null)

  /** Same pack content gives the same value on every device (name, kind, stickers with emojis, order). */
  fun fingerprint(name: String, animated: Boolean, stickers: List<Sticker>): String {
    val md = MessageDigest.getInstance("SHA-256")
    fun add(s: String) {
      md.update(s.toByteArray(Charsets.UTF_8))
      md.update(0)
    }
    add(name)
    add(if (animated) "a" else "s")
    stickers.forEach { s ->
      add(hex(MessageDigest.getInstance("SHA-256").digest(s.bytes)))
      add(s.emojis.joinToString(","))
      s.sound?.let { add("sound:" + hex(MessageDigest.getInstance("SHA-256").digest(it))) }
    }
    return hex(md.digest()).take(32)
  }

  private fun hex(b: ByteArray): String = b.joinToString("") { "%02x".format(it) }
}
