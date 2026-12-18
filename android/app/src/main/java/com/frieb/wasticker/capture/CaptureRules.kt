package com.frieb.wasticker.capture

import android.content.Context
import com.frieb.wasticker.bridge.optString
import org.json.JSONArray
import org.json.JSONObject

/**
 * Sticker-Magnet rules set in the app (stored by JS as app value [RULES_KEY]):
 * catch only screenshots of chosen apps, and "Express-Magnet" (save straight into a pack).
 * The app is read from the file name, e.g. Samsung's `Screenshot_20251205-011234_Instagram.jpg`.
 */
object CaptureRules {
  const val RULES_KEY = "fangRules"
  const val SEEN_KEY = "fangSeenApps"
  private const val MAX_SEEN = 12

  data class Rules(
    val onlyApps: Boolean = false,
    val apps: Set<String> = emptySet(),
    val express: Boolean = false,
    val takeSound: Boolean = true,
  )

  private val KNOWN_PACKAGES = mapOf(
    "com.instagram.android" to "Instagram",
    "com.google.android.youtube" to "YouTube",
    "com.zhiliaoapp.musically" to "TikTok",
    "com.ss.android.ugc.trill" to "TikTok",
    "com.whatsapp" to "WhatsApp",
    "org.telegram.messenger" to "Telegram",
    "com.facebook.katana" to "Facebook",
    "com.snapchat.android" to "Snapchat",
    "com.twitter.android" to "X",
    "com.reddit.frontpage" to "Reddit",
    "com.pinterest" to "Pinterest"
  )

  fun parse(json: String?): Rules {
    if (json.isNullOrBlank()) return Rules()
    return try {
      val o = JSONObject(json)
      val arr = o.optJSONArray("apps") ?: JSONArray()
      Rules(
        onlyApps = o.optBoolean("onlyApps", false),
        apps = (0 until arr.length()).map { arr.optString(it) }.filter { it.isNotBlank() }.toSet(),
        express = o.optBoolean("express", false),
        takeSound = o.optBoolean("takeSound", true)
      )
    } catch (_: Exception) {
      Rules()
    }
  }

  /** Keep original audio by default for a video opened through the Magnet, not for other media. */
  fun mediaForEditor(context: Context, media: Map<String, Any>): Map<String, Any> =
    if (media["kind"] == "video") {
      media + ("defaultStickerSound" to parse(OverlayPrefs.getAppValue(context, RULES_KEY)).takeSound)
    } else {
      media
    }

  /** App name in a screenshot or recording file name, or null when the phone writes none. */
  fun appFromName(displayName: String): String? {
    val base = displayName.substringBeforeLast('.')
    val last = base.substringAfterLast('_', "")
    if (last.isBlank() || last == base) return null
    if (last.all { it.isDigit() || it == '-' }) return null
    if (last.contains('.')) {
      KNOWN_PACKAGES[last.lowercase()]?.let { return it }
      val tail = last.substringAfterLast('.')
      return tail.replaceFirstChar { it.uppercase() }
    }
    return last
  }

  /** Distinct apps in these file names, most frequent first, at most [max]. */
  fun appsFromNames(names: List<String>, max: Int = 16): List<String> {
    val counts = LinkedHashMap<String, Int>()
    val display = HashMap<String, String>()
    for (name in names) {
      val app = appFromName(name) ?: continue
      val key = app.lowercase()
      display.putIfAbsent(key, app)
      counts[key] = (counts[key] ?: 0) + 1
    }
    return counts.entries.sortedByDescending { it.value }.take(max).map { display.getValue(it.key) }
  }

  /** Whether a capture from [app] is caught. With "only these apps", unknown apps are skipped. */
  fun allows(rules: Rules, app: String?): Boolean {
    if (!rules.onlyApps || rules.apps.isEmpty()) return true
    if (app == null) return false
    return rules.apps.any { it.equals(app, ignoreCase = true) }
  }

  /** Seen apps (JSON array) with [app] put first, at most [MAX_SEEN]. */
  fun addSeen(seenJson: String?, app: String): String {
    val list = try {
      val arr = JSONArray(seenJson ?: "[]")
      (0 until arr.length()).map { arr.optString(it) }
    } catch (_: Exception) {
      emptyList()
    }
    val next = (listOf(app) + list.filterNot { it.equals(app, ignoreCase = true) }).take(MAX_SEEN)
    return JSONArray(next).toString()
  }
}
