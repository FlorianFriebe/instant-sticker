package com.frieb.wasticker

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/**
 * Shared preferences synced between the floating Mini-Pill and the App Settings UI,
 * plus persistent storage for the Sammel-Modus ("Aufnahmen") Inbox.
 */
object OverlayPrefs {

  private const val PREF_NAME = "instant_sticker_prefs"
  private const val KEY_COUNTDOWN = "countdown_enabled"
  private const val KEY_COLLECT = "collect_mode_enabled"
  private const val KEY_INBOX = "captured_inbox_json"

  data class CapturedItem(
    val filePath: String,
    val mimeType: String,
    val createdAt: Long
  )

  private fun prefs(context: Context) =
    context.applicationContext.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)

  fun isCountdownEnabled(context: Context): Boolean =
    prefs(context).getBoolean(KEY_COUNTDOWN, false)

  fun setCountdownEnabled(context: Context, enabled: Boolean) {
    prefs(context).edit().putBoolean(KEY_COUNTDOWN, enabled).apply()
  }

  fun isCollectModeEnabled(context: Context): Boolean =
    prefs(context).getBoolean(KEY_COLLECT, false)

  fun setCollectModeEnabled(context: Context, enabled: Boolean) {
    prefs(context).edit().putBoolean(KEY_COLLECT, enabled).apply()
  }

  @Synchronized
  fun addToInbox(context: Context, file: File, mimeType: String): Int {
    val list = getInbox(context).toMutableList()
    list.add(0, CapturedItem(file.absolutePath, mimeType, System.currentTimeMillis()))
    val trimmed = list.take(25)
    saveInbox(context, trimmed)
    return trimmed.size
  }

  @Synchronized
  fun getInbox(context: Context): List<CapturedItem> {
    val raw = prefs(context).getString(KEY_INBOX, null) ?: return emptyList()
    return try {
      val arr = JSONArray(raw)
      val out = mutableListOf<CapturedItem>()
      for (i in 0 until arr.length()) {
        val obj = arr.getJSONObject(i)
        val path = obj.getString("filePath")
        if (File(path).exists()) {
          out.add(
            CapturedItem(
              filePath = path,
              mimeType = obj.optString("mimeType", "image/png"),
              createdAt = obj.optLong("createdAt", 0L)
            )
          )
        }
      }
      out
    } catch (_: Exception) {
      emptyList()
    }
  }

  @Synchronized
  fun removeFromInbox(context: Context, filePathOrUri: String): List<CapturedItem> {
    val cleanPath = filePathOrUri.removePrefix("file://")
    val list = getInbox(context).filterNot { it.filePath == cleanPath }
    try {
      File(cleanPath).delete()
    } catch (_: Exception) {}
    saveInbox(context, list)
    return list
  }

  @Synchronized
  fun clearInbox(context: Context) {
    getInbox(context).forEach {
      try { File(it.filePath).delete() } catch (_: Exception) {}
    }
    saveInbox(context, emptyList())
  }

  private fun saveInbox(context: Context, list: List<CapturedItem>) {
    val arr = JSONArray()
    for (item in list) {
      arr.put(
        JSONObject().apply {
          put("filePath", item.filePath)
          put("mimeType", item.mimeType)
          put("createdAt", item.createdAt)
        }
      )
    }
    prefs(context).edit().putString(KEY_INBOX, arr.toString()).apply()
  }
}
