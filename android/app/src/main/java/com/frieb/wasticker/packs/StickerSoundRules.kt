package com.frieb.wasticker.packs

/**
 * WhatsApp's limits for a sticker's sound (Ogg Opus or AAC in MP4), read from the file bytes alone.
 * One broken sound makes WhatsApp reject the whole pack, so a sound that fails here is never
 * offered to it. Pure JVM so it can be unit tested. Rules: github.com/WhatsApp/stickers, "Sticker sounds".
 */
object StickerSoundRules {
  const val MAX_BYTES = 256 * 1024
  const val MAX_DURATION_MS = 10_000L
  const val MAX_NAME_LENGTH = 128

  /** First WhatsApp version (Android) that plays sticker sounds; older ones ignore them. */
  const val MIN_WHATSAPP_VERSION = "2.26.48.10"

  const val BUSINESS_PACKAGE = "com.whatsapp.w4b"
  const val WHATSAPP_PACKAGE = "com.whatsapp"
  val MIN_BUSINESS_VERSION: String? = null
  const val OPUS_TIMESTAMP_GAP = "Lücke in den Zeitstempeln"

  /** Why a sound is refused, or [Ok] with its length. */
  sealed class Check {
    data class Ok(
      val durationMs: Long,
    ) : Check()

    data class Bad(
      val reason: String,
    ) : Check()
  }

  /** True for a plain file name WhatsApp accepts as sound: .opus or .m4a, no path parts, at most 128 characters. */
  fun isValidName(name: String): Boolean {
    if (name.isBlank() || name.length > MAX_NAME_LENGTH) return false
    if (name.contains('/') || name.contains('\\') || name.contains("..") || name.any { it.code < 32 }) return false
    val lower = name.lowercase()
    return lower.endsWith(".opus") || lower.endsWith(".m4a")
  }

  /** MIME type served for a sound file, or null when [name] is no sound. */
  fun mimeType(name: String): String? {
    val lower = name.lowercase()
    return when {
      lower.endsWith(".opus") -> "audio/ogg"
      lower.endsWith(".m4a") -> "audio/mp4"
      else -> null
    }
  }

  /** Checks name, size, container and length of a whole sound file. */
  fun check(
    name: String,
    bytes: ByteArray,
  ): Check {
    if (!isValidName(name)) return Check.Bad("Name")
    if (bytes.isEmpty()) return Check.Bad("Leer")
    if (bytes.size > MAX_BYTES) return Check.Bad("Zu groß")
    val durationMs =
      if (name.lowercase().endsWith(".opus")) {
        when (val info = OggOpusTimeline.check(bytes)) {
          is Check.Ok -> info.durationMs
          is Check.Bad -> return info
        }
      } else {
        val info = mp4Info(bytes) ?: return Check.Bad("Kein MP4-Ton")
        if (info.hasEditList) return Check.Bad("Edit-Liste")
        info.durationMs
      }
    if (durationMs <= 0L) return Check.Bad("Ohne Länge")
    if (durationMs > MAX_DURATION_MS) return Check.Bad("Zu lang")
    return Check.Ok(durationMs)
  }

  /** True when [versionName] (e.g. "2.26.50.3") is at least [MIN_WHATSAPP_VERSION]; false when unknown. */
  fun supportsStickerSounds(versionName: String?): Boolean =
    atLeast(versionName, MIN_WHATSAPP_VERSION)

  fun soundsAllowedFor(callerPackage: String?, callerVersion: String?): Boolean =
    callerPackage != BUSINESS_PACKAGE || atLeast(callerVersion, MIN_BUSINESS_VERSION)

  fun crossedSoundSupport(old: String?, new: String?): Boolean =
    old != null && versionParts(old) != null && !supportsStickerSounds(old) && supportsStickerSounds(new)

  private fun atLeast(version: String?, minimum: String?): Boolean {
    val have = versionParts(version ?: return false) ?: return false
    val need = versionParts(minimum ?: return false) ?: return false
    for (i in 0 until maxOf(have.size, need.size)) {
      val a = have.getOrElse(i) { 0 }
      val b = need.getOrElse(i) { 0 }
      if (a != b) return a > b
    }
    return true
  }

  private fun versionParts(version: String): List<Int>? {
    val parts = version.trim().split('.').map { part -> part.takeWhile { it.isDigit() } }
    if (parts.isEmpty() || parts[0].isEmpty()) return null
    return parts.map { it.toIntOrNull() ?: 0 }
  }

  internal fun opusDurationMs(bytes: ByteArray): Long? =
    (OggOpusTimeline.check(bytes) as? Check.Ok)?.durationMs

  /** What an MP4 file says about itself: movie length and whether any track has an edit list. */
  internal data class Mp4Info(
    val durationMs: Long,
    val hasEditList: Boolean,
  )

  private val CONTAINERS = setOf("moov", "trak", "edts", "mdia", "minf", "stbl", "udta")

  internal fun mp4Info(bytes: ByteArray): Mp4Info? {
    if (bytes.size < 8 || !startsWith(bytes, 4, "ftyp")) return null
    var durationMs = -1L
    var editList = false

    fun walk(
      from: Int,
      to: Int,
    ) {
      var at = from
      while (at + 8 <= to) {
        var size = be(bytes, at, 4)
        val type = String(bytes, at + 4, 4, Charsets.ISO_8859_1)
        var header = 8
        if (size == 1L && at + 16 <= to) {
          size = be(bytes, at + 8, 8)
          header = 16
        } else if (size == 0L) {
          size = (to - at).toLong()
        }
        if (size < header || at + size > to) return
        val end = (at + size).toInt()
        when (type) {
          "elst" -> editList = true
          "mvhd" -> durationMs = mvhdDurationMs(bytes, at + header, end) ?: durationMs
          in CONTAINERS -> walk(at + header, end)
        }
        at = end
      }
    }
    walk(0, bytes.size)
    if (durationMs < 0) return null
    return Mp4Info(durationMs, editList)
  }

  private fun mvhdDurationMs(
    bytes: ByteArray,
    at: Int,
    end: Int,
  ): Long? {
    if (at >= end) return null
    val version = bytes[at].toInt() and 0xFF
    val (scaleAt, durationAt, durationLen) = if (version ==
      1
    ) {
      Triple(at + 20, at + 24, 8)
    } else {
      Triple(at + 12, at + 16, 4)
    }
    if (durationAt + durationLen > end) return null
    val scale = be(bytes, scaleAt, 4)
    if (scale <= 0) return null
    return be(bytes, durationAt, durationLen) * 1000L / scale
  }

  private fun startsWith(
    bytes: ByteArray,
    at: Int,
    tag: String,
  ): Boolean {
    if (at < 0 || at + tag.length > bytes.size) return false
    for (i in tag.indices) if (bytes[at + i] != tag[i].code.toByte()) return false
    return true
  }

  private fun be(
    bytes: ByteArray,
    at: Int,
    len: Int,
  ): Long {
    var v = 0L
    for (i in 0 until len) v = (v shl 8) or (bytes[at + i].toLong() and 0xFF)
    return v
  }
}
