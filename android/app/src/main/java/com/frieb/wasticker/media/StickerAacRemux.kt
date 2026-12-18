package com.frieb.wasticker.media

import java.nio.ByteBuffer
import java.nio.ByteOrder

/** Repackages the Android AAC MP4 into a small conventional M4A without changing its audio samples. */
internal object StickerAacRemux {
  private val containers = setOf("moov", "trak", "mdia", "minf", "stbl")
  private val omitted = setOf("edts", "udta", "meta")

  private data class Box(val type: String, val body: Int, val end: Int)

  /** The MediaMuxer files are MP42; normal M4A files from other apps are left alone. */
  fun isAndroidContainer(bytes: ByteArray): Boolean =
    bytes.size >= 12 && tag(bytes, 4) == "ftyp" && tag(bytes, 8) == "mp42"

  /**
   * Moves movie metadata before the audio data, removes optional Android metadata and edit lists,
   * and uses 32-bit sizes and chunk offsets. Only accepts a self-contained, single-track AAC file.
   * The original mdat payload is copied verbatim; null means that callers must keep the original.
   */
  fun normalize(bytes: ByteArray): ByteArray? = runCatching {
    val top = boxes(bytes, 0, bytes.size)
    val moov = top.single { it.type == "moov" }
    val mdat = top.single { it.type == "mdat" }
    val tracks = boxes(bytes, moov.body, moov.end).filter { it.type == "trak" }
    require(tracks.size == 1)
    val media = boxes(bytes, tracks.single().body, tracks.single().end).single { it.type == "mdia" }
    val info = boxes(bytes, media.body, media.end).single { it.type == "minf" }
    val table = boxes(bytes, info.body, info.end).single { it.type == "stbl" }
    val entries = boxes(bytes, table.body, table.end)
    require(entries.count { it.type == "stsd" } == 1)
    require(entries.count { it.type == "stco" || it.type == "co64" } == 1)
    require(entries.count { it.type == "stts" } == 1)
    val ftyp = box("ftyp", "M4A ".toByteArray() + u32(0) + "M4A isomiso2".toByteArray())
    val payload = bytes.copyOfRange(mdat.body, mdat.end)
    val initial = rewrite(bytes, moov, mdat, 0)
    val destination = ftyp.size + initial.size + 8
    val movie = rewrite(bytes, moov, mdat, destination)
    require(initial.size == movie.size)
    ftyp + movie + box("mdat", payload)
  }.getOrNull()

  private fun rewrite(bytes: ByteArray, item: Box, mdat: Box, destination: Int): ByteArray {
    val body = bytes.copyOfRange(item.body, item.end)
    return when (item.type) {
      in containers -> {
        val children = boxes(bytes, item.body, item.end)
        box(item.type, join(children.filterNot { it.type in omitted }.map { rewrite(bytes, it, mdat, destination) }))
      }
      "stco", "co64" -> {
        val stride = if (item.type == "co64") 8 else 4
        require(body.size >= 8)
        val count = read32(body, 4)
        require(count >= 0 && body.size.toLong() == 8L + count.toLong() * stride)
        val offsets = (0 until count).map {
          val at = 8 + it * stride
          val old = if (stride == 8) read64(body, at) else read32(body, at).toLong() and 0xFFFFFFFFL
          require(old >= mdat.body && old < mdat.end)
          u32(destination + (old - mdat.body).toInt())
        }
        box("stco", body.copyOfRange(0, 8) + join(offsets))
      }
      "stts" -> box("stts", compactTimes(body))
      "stsd" -> box("stsd", canonicalDescription(body))
      else -> box(item.type, body)
    }
  }

  private fun compactTimes(body: ByteArray): ByteArray {
    require(body.size >= 8)
    val count = read32(body, 4)
    require(count >= 0 && body.size.toLong() == 8L + count.toLong() * 8)
    val runs = mutableListOf<Pair<Int, Int>>()
    repeat(count) { i ->
      val samples = read32(body, 8 + i * 8)
      val delta = read32(body, 12 + i * 8)
      require(samples > 0 && delta > 0)
      val last = runs.lastOrNull()
      if (last != null && last.second == delta) {
        require(last.first <= Int.MAX_VALUE - samples)
        runs[runs.lastIndex] = (last.first + samples) to delta
      } else {
        runs.add(samples to delta)
      }
    }
    return body.copyOfRange(0, 4) + u32(runs.size) + join(runs.map { u32(it.first) + u32(it.second) })
  }

  /** Rebuilds the MPEG-4 elementary stream descriptor with a nonzero ES ID and canonical lengths. */
  private fun canonicalDescription(body: ByteArray): ByteArray {
    require(body.size >= 8 && read32(body, 4) == 1)
    val entry = boxes(body, 8, body.size).single()
    require(entry.type == "mp4a" && entry.end - entry.body >= 28)
    val prefix = body.copyOfRange(entry.body, entry.body + 28)
    require(prefix[8] == 0.toByte() && prefix[9] == 0.toByte()) // version zero audio sample entry
    val esds = boxes(body, entry.body + 28, entry.end).single { it.type == "esds" }
    val source = aacConfig(body.copyOfRange(esds.body, esds.end))
    val decoderInfo = descriptor(5, source.config)
    val decoder = descriptor(4, byteArrayOf(0x40, 0x15, 0, 0, 0) + source.bitrates + decoderInfo)
    val elementary = descriptor(3, byteArrayOf(0, 1, 0) + decoder + descriptor(6, byteArrayOf(2)))
    return body.copyOfRange(0, 8) + box("mp4a", prefix + box("esds", u32(0) + elementary))
  }

  private data class Descriptor(val type: Int, val body: Int, val end: Int)

  private fun readDescriptor(bytes: ByteArray, start: Int, end: Int): Descriptor {
    require(start < end)
    var at = start + 1
    var length = 0
    repeat(4) {
      require(at < end)
      val value = bytes[at++].toInt() and 255
      length = (length shl 7) or (value and 127)
      if (value and 128 == 0) {
        require(length <= end - at)
        return Descriptor(bytes[start].toInt() and 255, at, at + length)
      }
    }
    error("Invalid elementary stream descriptor")
  }

  private data class AacConfig(val config: ByteArray, val bitrates: ByteArray)

  private fun aacConfig(bytes: ByteArray): AacConfig {
    val es = readDescriptor(bytes, 4, bytes.size)
    require(es.type == 3 && es.end - es.body >= 3)
    // Android/FFmpeg audio ES descriptors have no dependency, URL or OCR reference.
    require(bytes[es.body + 2].toInt() and 0xE0 == 0)
    val decoder = readDescriptor(bytes, es.body + 3, es.end)
    require(decoder.type == 4 && decoder.end - decoder.body >= 13)
    require(bytes[decoder.body].toInt() and 255 == 0x40)
    val config = readDescriptor(bytes, decoder.body + 13, decoder.end)
    require(config.type == 5 && config.end - config.body >= 2)
    return AacConfig(bytes.copyOfRange(config.body, config.end), bytes.copyOfRange(decoder.body + 5, decoder.body + 13))
  }

  private fun descriptor(type: Int, body: ByteArray): ByteArray {
    require(body.size < 128)
    return byteArrayOf(type.toByte(), 0x80.toByte(), 0x80.toByte(), 0x80.toByte(), body.size.toByte()) + body
  }

  private fun boxes(bytes: ByteArray, from: Int, to: Int): List<Box> {
    val result = mutableListOf<Box>()
    var at = from
    while (at < to) {
      require(to - at >= 8)
      var size = read32(bytes, at).toLong() and 0xFFFFFFFFL
      val type = tag(bytes, at + 4)
      var header = 8
      if (size == 1L) {
        require(to - at >= 16)
        size = read64(bytes, at + 8)
        header = 16
      } else if (size == 0L) {
        size = (to - at).toLong()
      }
      require(size in header.toLong()..(to - at).toLong())
      val end = at + size.toInt()
      result.add(Box(type, at + header, end))
      at = end
    }
    return result
  }

  private fun box(type: String, body: ByteArray): ByteArray =
    u32(body.size + 8) + type.toByteArray(Charsets.ISO_8859_1) + body

  private fun tag(bytes: ByteArray, at: Int): String = String(bytes, at, 4, Charsets.ISO_8859_1)

  private fun u32(value: Int): ByteArray = ByteBuffer.allocate(4).order(ByteOrder.BIG_ENDIAN).putInt(value).array()

  private fun read32(bytes: ByteArray, at: Int): Int = ByteBuffer.wrap(bytes, at, 4).int

  private fun read64(bytes: ByteArray, at: Int): Long = ByteBuffer.wrap(bytes, at, 8).long

  private fun join(parts: List<ByteArray>): ByteArray {
    val out = ByteArray(parts.sumOf { it.size })
    var at = 0
    for (part in parts) {
      part.copyInto(out, at)
      at += part.size
    }
    return out
  }
}
