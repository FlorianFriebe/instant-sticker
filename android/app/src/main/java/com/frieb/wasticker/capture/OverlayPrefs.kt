package com.frieb.wasticker.capture

import android.content.Context
import android.net.Uri
import com.frieb.wasticker.StickerWidgets
import com.frieb.wasticker.bridge.optString
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/**
 * Shared preferences for the native Sticker-Magnet watcher mode and the
 * captured screenshots/screen-recordings Inbox.
 */
object OverlayPrefs {

  private const val PREF_NAME = "instant_sticker_prefs"
  private const val KEY_AUTO_OPEN = "watcher_auto_open"
  private const val KEY_MAGNET_WANTED = "magnet_wanted"
  private const val KEY_INBOX = "captured_inbox_json"
  private const val KEY_APPEARANCE = "appearance_mode"
  private const val KEY_ONBOARDING_DONE = "onboarding_done"
  private const val KEY_HAPTICS = "haptics_enabled"
  private const val KEY_QUICK_TILE = "quick_tile_added"

  /** Most items the inbox keeps; matches the gallery's multi-select (MAX_GALLERY_SELECTION in JS). */
  const val INBOX_MAX = 100
  private val APPEARANCE_MODES = setOf("system", "light", "dark")

  data class CapturedItem(
    val uriString: String,
    val mimeType: String,
    val createdAt: Long,
    val fromMagnet: Boolean = false
  )

  private fun prefs(context: Context) =
    context.applicationContext.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)

  /** Whether the "Sticker-Magnet" tile is in the quick settings (kept by the tile service itself). */
  fun isQuickTileAdded(context: Context): Boolean = prefs(context).getBoolean(KEY_QUICK_TILE, false)

  fun setQuickTileAdded(context: Context, added: Boolean) {
    prefs(context).edit().putBoolean(KEY_QUICK_TILE, added).apply()
  }

  fun isAutoOpenEnabled(context: Context): Boolean =
    prefs(context).getBoolean(KEY_AUTO_OPEN, false)

  fun setAutoOpenEnabled(context: Context, enabled: Boolean) {
    prefs(context).edit().putBoolean(KEY_AUTO_OPEN, enabled).apply()
  }

  /** The person switched the Sticker-Magnet on and not off since; it then comes back after a restart. */
  fun isMagnetWanted(context: Context): Boolean = prefs(context).getBoolean(KEY_MAGNET_WANTED, false)

  fun setMagnetWanted(context: Context, wanted: Boolean) {
    prefs(context).edit().putBoolean(KEY_MAGNET_WANTED, wanted).apply()
  }

  /** "Erscheinungsbild": "system", "light" or "dark". Unknown values fall back to "system". */
  fun getAppearanceMode(context: Context): String =
    normalizeAppearanceMode(prefs(context).getString(KEY_APPEARANCE, null))

  fun setAppearanceMode(context: Context, mode: String) {
    prefs(context).edit().putString(KEY_APPEARANCE, normalizeAppearanceMode(mode)).apply()
  }

  fun isOnboardingDone(context: Context): Boolean =
    prefs(context).getBoolean(KEY_ONBOARDING_DONE, false)

  fun setOnboardingDone(context: Context, done: Boolean) {
    prefs(context).edit().putBoolean(KEY_ONBOARDING_DONE, done).apply()
  }

  /** Small values JS keeps on the phone ("Mein Stil" …), stored as text under "js_<key>". */
  fun getAppValue(context: Context, key: String): String? =
    prefs(context).getString("js_$key", null)

  fun setAppValue(context: Context, key: String, value: String?) {
    prefs(context).edit().apply { if (value == null) remove("js_$key") else putString("js_$key", value) }.apply()
  }

  /** "Vibration" setting for haptic feedback in the UI; on by default. */
  fun isHapticsEnabled(context: Context): Boolean =
    prefs(context).getBoolean(KEY_HAPTICS, true)

  fun setHapticsEnabled(context: Context, enabled: Boolean) {
    prefs(context).edit().putBoolean(KEY_HAPTICS, enabled).apply()
  }

  fun normalizeAppearanceMode(mode: String?): String =
    if (mode != null && mode in APPEARANCE_MODES) mode else "system"

  @Synchronized
  fun addToInbox(context: Context, uriString: String, mimeType: String, fromMagnet: Boolean = false): Int {
    val list = getInbox(context).filterNot { it.uriString == uriString }.toMutableList()
    list.add(0, CapturedItem(uriString, mimeType, System.currentTimeMillis(), fromMagnet))
    val trimmed = list.take(INBOX_MAX)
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
        val uriStr = obj.optString("uriString", obj.optString("filePath", ""))
        if (uriStr.isBlank()) continue
        if (uriStr.startsWith("content://")) {
          out.add(
            CapturedItem(
              uriString = uriStr,
              mimeType = obj.optString("mimeType", "image/png"),
              createdAt = obj.optLong("createdAt", 0L),
              fromMagnet = obj.optBoolean("fromMagnet", true)
            )
          )
        } else {
          val cleanPath = uriStr.removePrefix("file://")
          if (File(cleanPath).exists()) {
            out.add(
              CapturedItem(
                uriString = "file://$cleanPath",
                mimeType = obj.optString("mimeType", "image/png"),
                createdAt = obj.optLong("createdAt", 0L),
                fromMagnet = obj.optBoolean("fromMagnet", false)
              )
            )
          }
        }
      }
      out
    } catch (_: Exception) {
      emptyList()
    }
  }

  @Synchronized
  fun removeFromInbox(context: Context, uriString: String): List<CapturedItem> {
    val list = getInbox(context).filterNot {
      it.uriString == uriString || it.uriString.removePrefix("file://") == uriString.removePrefix("file://")
    }
    if (uriString.startsWith("file://")) {
      try {
        File(uriString.removePrefix("file://")).delete()
      } catch (_: Exception) {}
    }
    saveInbox(context, list)
    return list
  }

  /** "Weiter bearbeiten": puts a picture that just arrived under "Aufnahmen"; returns where it is kept. */
  @Synchronized
  fun keepInInbox(context: Context, uri: Uri, mimeType: String): String {
    val kept = CaptureFiles.adopt(context, uri).toString()
    // The Magnet lists its captures itself, with what it knows about them.
    if (getInbox(context).none { it.uriString == kept }) addToInbox(context, kept, mimeType)
    return kept
  }

  /** Its sticker is saved: off the list, while the file stays until [CaptureFiles.sweep]. */
  @Synchronized
  fun finishInInbox(context: Context, uriString: String) {
    val list = getInbox(context)
    val open = list.filterNot { it.uriString == uriString }
    if (open.size < list.size) saveInbox(context, open)
  }

  @Synchronized
  fun clearInbox(context: Context) {
    getInbox(context).forEach {
      if (it.uriString.startsWith("file://")) {
        try {
          File(it.uriString.removePrefix("file://")).delete()
        } catch (_: Exception) {}
      }
    }
    saveInbox(context, emptyList())
  }

  private fun saveInbox(context: Context, list: List<CapturedItem>) {
    val arr = JSONArray()
    for (item in list) {
      arr.put(
        JSONObject().apply {
          put("uriString", item.uriString)
          put("mimeType", item.mimeType)
          put("createdAt", item.createdAt)
          put("fromMagnet", item.fromMagnet)
        }
      )
    }
    prefs(context).edit().putString(KEY_INBOX, arr.toString()).apply()
    StickerWidgets.updateAll(context)
  }
}
