package com.frieb.wasticker.packs

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class StickerSoundRulesTest {
  private fun le(
    v: Long,
    len: Int,
  ) = ByteArray(len) { i -> (v shr (8 * i)).toByte() }

  private fun be(
    v: Long,
    len: Int,
  ) = ByteArray(len) { i -> (v shr (8 * (len - 1 - i))).toByte() }

  private fun oggPage(
    granule: Long,
    body: ByteArray,
  ): ByteArray {
    require(body.size < 255)
    return "OggS".toByteArray() + byteArrayOf(0, 0) + le(granule, 8) + ByteArray(12) +
      byteArrayOf(1, body.size.toByte()) + body
  }

  /** A minimal Ogg Opus file of [seconds] with [preSkip] samples and [padding] bytes of fake audio. */
  fun opus(
    seconds: Double,
    preSkip: Int = 312,
    padding: Int = 0,
  ): ByteArray {
    val head = "OpusHead".toByteArray() + byteArrayOf(1, 1) + le(preSkip.toLong(), 2) + le(48_000, 4) + ByteArray(3)
    val tags = "OpusTags".toByteArray() + ByteArray(8)
    val samples = preSkip + (seconds * 48_000).toLong()
    var out = oggPage(0, head) + oggPage(0, tags)
    var left = padding
    while (left > 0) {
      val n = minOf(left, 200)
      out += oggPage(-1, ByteArray(n))
      left -= n
    }
    return out + oggPage(samples, ByteArray(10))
  }

  private fun box(
    type: String,
    body: ByteArray,
  ) = be((8 + body.size).toLong(), 4) + type.toByteArray() + body

  private fun mvhd(
    scale: Long,
    duration: Long,
  ) = box("mvhd", byteArrayOf(0, 0, 0, 0) + ByteArray(8) + be(scale, 4) + be(duration, 4) + ByteArray(80))

  fun m4a(
    seconds: Double,
    editList: Boolean = false,
  ): ByteArray {
    val trak = box("trak", if (editList) box("edts", box("elst", ByteArray(16))) else box("tkhd", ByteArray(84)))
    return box("ftyp", "M4A ".toByteArray() + ByteArray(4)) +
      box("moov", mvhd(1000, (seconds * 1000).toLong()) + trak) + box("mdat", ByteArray(32))
  }

  @Test
  fun acceptsOnlyPlainOpusOrM4aNames() {
    assertTrue(StickerSoundRules.isValidName("st_1_s2.opus"))
    assertTrue(StickerSoundRules.isValidName("a.M4A"))
    assertFalse(StickerSoundRules.isValidName("a.mp3"))
    assertFalse(StickerSoundRules.isValidName("../a.opus"))
    assertFalse(StickerSoundRules.isValidName("x/a.opus"))
    assertFalse(StickerSoundRules.isValidName("a".repeat(124) + ".opus"))
    assertTrue(StickerSoundRules.isValidName("a".repeat(123) + ".opus"))
  }

  @Test
  fun servesAudioMimeTypes() {
    assertEquals("audio/ogg", StickerSoundRules.mimeType("a.opus"))
    assertEquals("audio/mp4", StickerSoundRules.mimeType("a.m4a"))
    assertNull(StickerSoundRules.mimeType("a.webp"))
  }

  @Test
  fun readsOpusLengthWithoutPreSkip() {
    assertEquals(4_200L, StickerSoundRules.opusDurationMs(opus(4.2)))
    assertEquals(StickerSoundRules.Check.Ok(10_000L), StickerSoundRules.check("a.opus", opus(10.0)))
  }

  @Test
  fun refusesBrokenTooLongOrTooBigOpus() {
    assertTrue(StickerSoundRules.check("a.opus", opus(10.5)) is StickerSoundRules.Check.Bad)
    assertTrue(StickerSoundRules.check("a.opus", opus(3.0, padding = 260 * 1024)) is StickerSoundRules.Check.Bad)
    assertTrue(StickerSoundRules.check("a.opus", "RIFF0000WEBP".toByteArray()) is StickerSoundRules.Check.Bad)
    assertTrue(StickerSoundRules.check("a.opus", ByteArray(0)) is StickerSoundRules.Check.Bad)
    // An Ogg stream that is not Opus (e.g. Vorbis)
    val vorbis = "OggS".toByteArray() + ByteArray(22) + byteArrayOf(1, 10) + "\u0001vorbis000".toByteArray()
    assertTrue(StickerSoundRules.check("a.opus", vorbis) is StickerSoundRules.Check.Bad)
    // Cut off in the middle of a page
    val whole = opus(2.0)
    assertTrue(StickerSoundRules.check("a.opus", whole.copyOf(whole.size - 4)) is StickerSoundRules.Check.Bad)
  }

  @Test
  fun acceptsM4aWithoutEditList() {
    assertEquals(StickerSoundRules.Check.Ok(6_500L), StickerSoundRules.check("a.m4a", m4a(6.5)))
  }

  @Test
  fun refusesM4aWithEditListOrTooLong() {
    assertEquals(StickerSoundRules.Check.Bad("Edit-Liste"), StickerSoundRules.check("a.m4a", m4a(3.0, editList = true)))
    assertEquals(StickerSoundRules.Check.Bad("Zu lang"), StickerSoundRules.check("a.m4a", m4a(12.0)))
    assertTrue(StickerSoundRules.check("a.m4a", opus(2.0)) is StickerSoundRules.Check.Bad)
  }

  @Test
  fun knowsWhichWhatsAppPlaysSounds() {
    assertTrue(StickerSoundRules.supportsStickerSounds("2.26.48.10"))
    assertTrue(StickerSoundRules.supportsStickerSounds("2.26.48.11"))
    assertTrue(StickerSoundRules.supportsStickerSounds("2.26.50.2"))
    assertTrue(StickerSoundRules.supportsStickerSounds("2.27.1.0"))
    assertTrue(StickerSoundRules.supportsStickerSounds("2.26.48.10-beta"))
    assertFalse(StickerSoundRules.supportsStickerSounds("2.26.48.9"))
    assertFalse(StickerSoundRules.supportsStickerSounds("2.26.47.20"))
    assertFalse(StickerSoundRules.supportsStickerSounds("2.25.99.99"))
    assertFalse(StickerSoundRules.supportsStickerSounds(null))
    assertFalse(StickerSoundRules.supportsStickerSounds("unbekannt"))
  }
}
