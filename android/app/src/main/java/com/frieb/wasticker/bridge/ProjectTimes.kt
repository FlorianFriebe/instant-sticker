package com.frieb.wasticker.bridge

import org.json.JSONArray
import org.json.JSONObject

/**
 * "Wieder bearbeiten" of videos: a project keeps only the trimmed part of the video
 * ([com.frieb.wasticker.media.VideoClip]). These helpers read the range a project needs and move
 * every time in the project (trim, frame edits, media length) onto the shorter clip.
 */
internal object ProjectTimes {
  /** Seconds kept before and after the trimmed range, so the trim can still be widened a bit. */
  const val MARGIN_MS = 1_000L

  /** Only worth it when the clip is clearly shorter than the video. */
  private const val MIN_SAVING = 0.7

  class Range(val uri: String, val fromMs: Long, val toMs: Long)

  /** The range to keep of the project's video, or null (no video, nothing to gain, odd project). */
  fun rangeOf(project: JSONObject): Range? {
    val original = project.optJSONObject("original") ?: return null
    if (original.optString("kind") != "video") return null
    val uri = original.optString("uri").ifBlank { return null }
    val duration = original.optLong("durationMs")
    val style = project.optJSONObject("settings")?.optJSONObject("style") ?: return null
    val start = style.optLong("trimStartMs", -1)
    val end = style.optLong("trimEndMs", -1)
    if (duration <= 0 || start < 0 || end <= start) return null
    val sound = project.optJSONObject("sound")
    val placement = sound?.optJSONObject("placement")
    // A shifted original sound can require media outside the image's trim. Preserve the full source.
    val sourceNeedsFullVideo = sound?.optString("source") != "original" ||
      placement?.optBoolean("linked") != true ||
      placement?.optLong("shiftMs") != 0L ||
      project.optJSONObject("settings")?.has("stillFrameMs") == true
    if (sound != null && sound.optString("source") != "off" && sourceNeedsFullVideo) return null
    // Every media entry must be this video, or a shift would move a different file's times.
    var other = false
    visitMedia(project) { if (it.optString("uri") != uri) other = true }
    if (other) return null
    val from = (start - MARGIN_MS).coerceAtLeast(0)
    val to = (end + MARGIN_MS).coerceAtMost(duration)
    if (to - from > duration * MIN_SAVING) return null
    return Range(uri, from, to)
  }

  /** Moves all times by [offsetMs] onto a clip of [durationMs]. */
  fun shift(project: JSONObject, offsetMs: Long, durationMs: Long) {
    visitMedia(project) { it.put("durationMs", durationMs) }
    val settings = project.optJSONObject("settings") ?: return
    val style = settings.optJSONObject("style") ?: return
    val start = (style.optLong("trimStartMs") - offsetMs).coerceIn(0, durationMs)
    val end = (style.optLong("trimEndMs") - offsetMs).coerceIn(start, durationMs)
    style.put("trimStartMs", start)
    style.put("trimEndMs", end)
    for (key in listOf("frameDrops", "frameHolds")) {
      val times = style.optJSONArray(key) ?: continue
      val moved = JSONArray()
      for (i in 0 until times.length()) moved.put((times.optLong(i) - offsetMs).coerceAtLeast(0))
      style.put(key, moved)
    }
    if (settings.has("stillFrameMs") && !settings.isNull("stillFrameMs")) {
      settings.put("stillFrameMs", (settings.optLong("stillFrameMs") - offsetMs).coerceIn(0, durationMs))
    }
    project.optJSONObject("sound")?.optJSONObject("placement")?.let { placement ->
      placement.put("fromMs", (placement.optLong("fromMs") - offsetMs).coerceIn(0, durationMs))
      placement.put("toMs", (placement.optLong("toMs") - offsetMs).coerceIn(0, durationMs))
    }
    val factors = style.optJSONArray("frameFactors") ?: return
    for (i in 0 until factors.length()) {
      val entry = factors.optJSONObject(i) ?: continue
      entry.put("atMs", (entry.optLong("atMs") - offsetMs).coerceAtLeast(0))
    }
  }

  /** Every LoadedMedia-like object (has "uri" and "durationMs"). */
  private fun visitMedia(value: Any?, action: (JSONObject) -> Unit) {
    when (value) {
      is JSONObject -> {
        if (value.has("uri") && value.has("durationMs")) action(value)
        value.keys().asSequence().toList().forEach { visitMedia(value.opt(it), action) }
      }
      is JSONArray -> (0 until value.length()).forEach { visitMedia(value.opt(it), action) }
    }
  }
}
