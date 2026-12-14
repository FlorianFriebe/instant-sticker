package com.frieb.wasticker.packs

/**
 * WhatsApp's limits for one sticker and a pack's tray icon, read from the file bytes alone.
 * Received packs are checked against them so that "Zu WhatsApp hinzufügen" never fails later
 * with WhatsApp's own unclear message. Pure JVM so it can be unit tested.
 */
object WhatsAppStickerRules {
  const val SIDE = 512
  const val MAX_STATIC_BYTES = 100 * 1024
  const val MAX_ANIMATED_BYTES = 500 * 1024
  const val TRAY_SIDE = 96
  const val MAX_TRAY_BYTES = 50 * 1024

  /** What a WebP header says: canvas size and whether it is animated; null when it is no WebP. */
  data class WebpInfo(
    val width: Int,
    val height: Int,
    val animated: Boolean,
  )

  fun webpInfo(b: ByteArray): WebpInfo? {
    if (b.size < 30 || ascii(b, 0) != "RIFF" || ascii(b, 8) != "WEBP") return null
    val data = 20
    return when (ascii(b, 12)) {
      "VP8X" ->
        WebpInfo(
          width = 1 + le24(b, data + 4),
          height = 1 + le24(b, data + 7),
          animated = (b[data].toInt() and 0x02) != 0,
        )
      "VP8L" -> {
        if (u(b, data) != 0x2F) return null
        val bits = le32(b, data + 1)
        WebpInfo(1 + (bits and 0x3FFF), 1 + ((bits ushr 14) and 0x3FFF), animated = false)
      }
      "VP8 " -> {
        // Frame tag (3 bytes), start code 9D 01 2A, then 14-bit width and height.
        if (u(b, data + 3) != 0x9D || u(b, data + 4) != 0x01 || u(b, data + 5) != 0x2A) return null
        WebpInfo(le16(b, data + 6) and 0x3FFF, le16(b, data + 8) and 0x3FFF, animated = false)
      }
      else -> null
    }
  }

  /**
   * Why sticker [number] (counted from 1) would be refused by WhatsApp in a pack that is
   * [animatedPack], in words for the person; null when it fits.
   */
  fun stickerProblem(
    bytes: ByteArray,
    animatedPack: Boolean,
    number: Int,
  ): String? {
    val info = webpInfo(bytes) ?: return "Sticker $number ist kein gültiges WebP-Bild."
    if (info.width != SIDE || info.height != SIDE) {
      return "Sticker $number ist ${info.width}×${info.height} Pixel groß, WhatsApp braucht genau 512×512."
    }
    if (info.animated != animatedPack) {
      return if (animatedPack) {
        "Sticker $number ist ein Standbild in einem animierten Pack. WhatsApp mischt das nicht."
      } else {
        "Sticker $number ist animiert, das Pack aber nicht. WhatsApp mischt das nicht."
      }
    }
    val max = if (animatedPack) MAX_ANIMATED_BYTES else MAX_STATIC_BYTES
    if (bytes.size > max) {
      return "Sticker $number ist ${bytes.size / 1024} KB groß, WhatsApp erlaubt höchstens ${max / 1024} KB."
    }
    return null
  }

  /** True when [png] can be WhatsApp's tray icon as it is: a 96×96 PNG of at most 50 KB. */
  fun trayFits(png: ByteArray): Boolean {
    val signature = byteArrayOf(0x89.toByte(), 'P'.code.toByte(), 'N'.code.toByte(), 'G'.code.toByte())
    if (png.size < 24 || png.size > MAX_TRAY_BYTES) return false
    if (!(0 until 4).all { png[it] == signature[it] } || ascii(png, 12) != "IHDR") return false
    return be32(png, 16) == TRAY_SIDE && be32(png, 20) == TRAY_SIDE
  }

  private fun ascii(
    b: ByteArray,
    at: Int,
  ): String = String(b, at, 4, Charsets.US_ASCII)

  private fun u(
    b: ByteArray,
    i: Int,
  ): Int = b[i].toInt() and 0xFF

  private fun le16(
    b: ByteArray,
    at: Int,
  ): Int = u(b, at) or (u(b, at + 1) shl 8)

  private fun le24(
    b: ByteArray,
    at: Int,
  ): Int = le16(b, at) or (u(b, at + 2) shl 16)

  private fun le32(
    b: ByteArray,
    at: Int,
  ): Int = le24(b, at) or (u(b, at + 3) shl 24)

  private fun be32(
    b: ByteArray,
    at: Int,
  ): Int = (u(b, at) shl 24) or (u(b, at + 1) shl 16) or (u(b, at + 2) shl 8) or u(b, at + 3)
}
