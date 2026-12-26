package com.frieb.wasticker.packs

import com.frieb.wasticker.bridge.optString
import com.frieb.wasticker.packs.StickerPackStore.PackRecord
import com.frieb.wasticker.packs.StickerPackStore.StickerEntry
import org.json.JSONArray
import org.json.JSONObject

/** The JSON format of packs_index.json (all packs and their sticker entries). No file access. */
internal object PackIndexJson {
  /** Packs from the index text; throws on broken JSON (the caller then starts empty). */
  fun parse(text: String): MutableList<PackRecord> {
    val root = JSONObject(text)
    val arr = root.optJSONArray("packs") ?: JSONArray()
    val list = mutableListOf<PackRecord>()
    for (i in 0 until arr.length()) {
      val obj = arr.getJSONObject(i)
      val stickersJson = obj.optJSONArray("stickers") ?: JSONArray()
      val stickers = mutableListOf<StickerEntry>()
      for (j in 0 until stickersJson.length()) {
        val s = stickersJson.getJSONObject(j)
        val emArr = s.optJSONArray("emojis") ?: JSONArray()
        val emList = mutableListOf<String>()
        for (k in 0 until emArr.length()) {
          emList.add(emArr.getString(k))
        }
        if (emList.isEmpty()) emList.add("😂")
        stickers.add(
          StickerEntry(
            fileName = s.getString("fileName"),
            emojis = emList.take(3),
            isPlaceholder = s.optBoolean("isPlaceholder", false),
            sizeBytes = s.optLong("sizeBytes", 0L),
            createdAt = s.optLong("createdAt", 0L),
            soundFile = s.optString("soundFile", "").ifBlank { null },
            text = s.optString("text", "").ifBlank { null },
          ),
        )
      }
      list.add(
        PackRecord(
          identifier = obj.getString("identifier"),
          name = obj.getString("name"),
          publisher = obj.optString("publisher", "Instant Sticker"),
          trayImageFile = obj.optString("trayImageFile", "tray.png"),
          animated = obj.optBoolean("animated", false),
          imageDataVersion = obj.optLong("imageDataVersion", 1L),
          addedToWhatsApp = obj.optBoolean("addedToWhatsApp", false),
          stickers = stickers,
          soundsMuted = obj.optBoolean("soundsMuted", false),
        ),
      )
    }
    return list
  }

  /** Index text for [packs], pretty-printed like before. */
  fun serialize(packs: List<PackRecord>): String {
    val arr = JSONArray()
    for (p in packs) {
      val stArr = JSONArray()
      for (s in p.stickers) {
        val emArr = JSONArray()
        s.emojis.take(3).forEach { emArr.put(it) }
        stArr.put(
          JSONObject().apply {
            put("fileName", s.fileName)
            put("emojis", emArr)
            put("isPlaceholder", s.isPlaceholder)
            put("sizeBytes", s.sizeBytes)
            put("createdAt", s.createdAt)
            s.soundFile?.let { put("soundFile", it) }
            s.text?.let { put("text", it) }
          },
        )
      }
      arr.put(
        JSONObject().apply {
          put("identifier", p.identifier)
          put("name", p.name)
          put("publisher", p.publisher)
          put("trayImageFile", p.trayImageFile)
          put("animated", p.animated)
          put("imageDataVersion", p.imageDataVersion)
          put("addedToWhatsApp", p.addedToWhatsApp)
          if (p.soundsMuted) put("soundsMuted", true)
          put("stickers", stArr)
        },
      )
    }
    return JSONObject().put("packs", arr).toString(2)
  }
}
