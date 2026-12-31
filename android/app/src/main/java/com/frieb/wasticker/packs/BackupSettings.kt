package com.frieb.wasticker.packs

import org.json.JSONObject

/**
 * The settings a backup carries next to the packs ("Mein Stil", colour slots, "Dein Name",
 * Sticker-Magnet rules, appearance …). Only the keys listed here travel: values that belong to
 * one phone (update reminders, WhatsApp state, installed apps) stay where they are.
 * Pure JVM so it can be unit tested; reading validates because the file comes from outside.
 */
object BackupSettings {
  /** App values JS keeps under these keys (see the *_KEY constants in src/). */
  val JS_KEYS =
    setOf(
      "packs.publisher",
      "myStyle",
      "colorWay",
      "palette",
      "fangRules",
      "cornerOwn",
      "cornerStart",
      "exportQuality",
      "autoTrimLoop",
      "recentEmojis",
      "galleryColumns",
      "galleryColumns.hoch",
      "galleryColumns.quer",
      "packGridColumns",
    )
  private const val MAX_VALUE_CHARS = 32_000

  data class Snapshot(
    val js: Map<String, String>,
    val appearance: String?,
    val haptics: Boolean?,
    val autoOpen: Boolean?,
  ) {
    val isEmpty: Boolean get() = js.isEmpty() && appearance == null && haptics == null && autoOpen == null
  }

  fun toJson(s: Snapshot): String =
    JSONObject()
      .apply {
        put("js", JSONObject().apply { s.js.filterKeys { it in JS_KEYS }.forEach { (k, v) -> put(k, v) } })
        s.appearance?.let { put("appearance", it) }
        s.haptics?.let { put("haptics", it) }
        s.autoOpen?.let { put("autoOpen", it) }
      }.toString()

  /** Reads what a backup carries; unknown keys, wrong types and oversized values are left out. */
  fun parse(json: String): Snapshot {
    val root = runCatching { JSONObject(json) }.getOrNull() ?: return Snapshot(emptyMap(), null, null, null)
    val js = HashMap<String, String>()
    root.optJSONObject("js")?.let { obj ->
      obj.keys().forEach { k ->
        val v = obj.opt(k)
        if (k in JS_KEYS && v is String && v.length <= MAX_VALUE_CHARS) js[k] = v
      }
    }
    val appearance = (root.opt("appearance") as? String)?.takeIf { it in setOf("system", "light", "dark") }
    return Snapshot(js, appearance, root.opt("haptics") as? Boolean, root.opt("autoOpen") as? Boolean)
  }
}
