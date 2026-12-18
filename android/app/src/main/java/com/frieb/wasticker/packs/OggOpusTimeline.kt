package com.frieb.wasticker.packs

import java.io.ByteArrayOutputStream

/** Checks Ogg Opus page granules against the decoded sample counts of completed packets. */
internal object OggOpusTimeline {
  private const val RATE = 48_000L

  private fun invalid() = StickerSoundRules.Check.Bad("Kein Ogg Opus")

  private fun gap() = StickerSoundRules.Check.Bad(StickerSoundRules.OPUS_TIMESTAMP_GAP)

  fun check(bytes: ByteArray): StickerSoundRules.Check {
    var at = 0
    var packetIndex = 0
    var preSkip = 0
    var granule = 0L
    var ended = false
    val packet = ByteArrayOutputStream()
    while (at < bytes.size) {
      if (ended || at + 27 > bytes.size || !tag(bytes, at, "OggS")) return invalid()
      val flags = bytes[at + 5].toInt() and 0xFF
      if ((flags and 1 != 0) != (packet.size() > 0)) return invalid()
      val position = le(bytes, at + 6, 8)
      val count = bytes[at + 26].toInt() and 0xFF
      var body = at + 27 + count
      if (body > bytes.size) return invalid()
      var samples = 0L
      var completed = false
      var header = false
      for (i in 0 until count) {
        val size = bytes[at + 27 + i].toInt() and 0xFF
        if (body + size > bytes.size) return invalid()
        packet.write(bytes, body, size)
        body += size
        if (size == 255) continue
        val data = packet.toByteArray()
        packet.reset()
        completed = true
        when (packetIndex++) {
          0 -> {
            if (data.size < 19 || !tag(data, 0, "OpusHead")) return invalid()
            preSkip = le(data, 10, 2).toInt()
            header = true
          }
          1 -> {
            if (!tag(data, 0, "OpusTags")) return invalid()
            header = true
          }
          else -> {
            val packetSamples = packetSamples(data) ?: return invalid()
            samples += packetSamples
          }
        }
      }
      ended = flags and 4 != 0
      if (samples > 0) {
        val expected = granule + samples
        if (position != expected && !(ended && position in granule..expected)) return gap()
        granule = position
      } else if (header) {
        if (position != 0L) return gap()
      } else if (!completed && position != -1L) {
        return gap()
      }
      at = body
    }
    if (!ended || packetIndex < 3 || packet.size() != 0) return invalid()
    return StickerSoundRules.Check.Ok((granule - preSkip).coerceAtLeast(0L) * 1000L / RATE)
  }

  /** RFC 6716: TOC configuration encodes frame duration; low two bits encode frame count. */
  internal fun packetSamples(packet: ByteArray): Int? {
    if (packet.isEmpty()) return null
    val toc = packet[0].toInt() and 0xFF
    val config = toc shr 3
    val frameSamples = when {
      config < 12 -> intArrayOf(480, 960, 1920, 2880)[config % 4]
      config < 16 -> if (config % 2 == 0) 480 else 960
      else -> intArrayOf(120, 240, 480, 960)[config % 4]
    }
    val frames = when (toc and 3) {
      0 -> 1
      1, 2 -> 2
      else -> if (packet.size >= 2) packet[1].toInt() and 63 else return null
    }
    return (frameSamples * frames).takeIf { it in 1..5760 }
  }

  private fun tag(bytes: ByteArray, at: Int, tag: String): Boolean =
    at + tag.length <= bytes.size && tag.indices.all { bytes[at + it] == tag[it].code.toByte() }

  private fun le(bytes: ByteArray, at: Int, len: Int): Long {
    var value = 0L
    for (i in len - 1 downTo 0) value = (value shl 8) or (bytes[at + i].toLong() and 0xFF)
    return value
  }
}
