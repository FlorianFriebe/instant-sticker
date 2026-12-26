package com.frieb.wasticker.packs

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import com.frieb.wasticker.bridge.SoundCalls
import com.frieb.wasticker.capture.OverlayPrefs
import com.frieb.wasticker.media.StickerAacRemux
import com.frieb.wasticker.media.StickerAacRemuxTest
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.ByteArrayOutputStream
import java.io.File

/** A sticker's sound is stored, swapped, removed and deleted with it; WhatsApp only gets valid sounds. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class StickerPackSoundsTest {
  private lateinit var context: Context
  private val sounds = StickerSoundRulesTest()

  @Before
  fun setUp() {
    context = RuntimeEnvironment.getApplication()
    File(context.filesDir, "sticker_packs").deleteRecursively()
    PackTrash.empty(context)
  }

  private fun addSticker(): StickerPackStore.AddedStickerOutcome {
    val preview = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888)
    try {
      return StickerPackStore.addEncodedSticker(context, byteArrayOf(1, 2, 3), preview, false, emptyList())
    } finally {
      preview.recycle()
    }
  }

  private fun entry(
    packId: String,
    fileName: String,
  ) = StickerPackStore.getPackById(context, packId)!!.stickers.first { it.fileName == fileName }

  @Test
  fun existingAacContainerIsRepairedOnceWithoutChangingPackIdentity() {
    val added = addSticker()
    val packId = added.pack.identifier
    val name = added.entry.fileName
    val original = StickerAacRemuxTest().fixture(withEditList = false)
    StickerPackStore.setStickerSound(context, packId, name, original, "m4a")
    val before = StickerPackStore.getPackById(context, packId)!!.imageDataVersion
    val old = entry(packId, name).soundFile!!
    val directory = StickerPackStore.packDir(context, packId)
    StickerAacRepair.repairPack(context, packId)
    val repaired = entry(packId, name).soundFile!!
    assertTrue(repaired != old)
    assertFalse(File(directory, old).exists())
    assertArrayEquals(StickerAacRemux.normalize(original)!!, File(directory, repaired).readBytes())
    assertEquals(before + 1, StickerPackStore.getPackById(context, packId)!!.imageDataVersion)
    StickerAacRepair.repairPack(context, packId)
    assertEquals(repaired, entry(packId, name).soundFile)
    assertEquals(before + 1, StickerPackStore.getPackById(context, packId)!!.imageDataVersion)
  }

  @Test
  fun soundSupportUpgradeRefreshesOnlySoundPacksOnce() {
    val added = addSticker()
    val packId = added.pack.identifier
    StickerPackStore.setStickerSound(context, packId, added.entry.fileName, sounds.opus(2.0))
    val muted = StickerPackStore.createCustomPack(context, "Ohne Ton", false)
    val version = StickerPackStore.getPackById(context, packId)!!.imageDataVersion
    OverlayPrefs.setAppValue(context, "last_whatsapp_version", null)
    WhatsAppSoundUpdate.refresh(context, "2.26.40")
    assertEquals(version, StickerPackStore.getPackById(context, packId)!!.imageDataVersion)
    WhatsAppSoundUpdate.refresh(context, "2.26.48.10")
    assertEquals(version + 1, StickerPackStore.getPackById(context, packId)!!.imageDataVersion)
    assertEquals(muted.imageDataVersion, StickerPackStore.getPackById(context, muted.identifier)!!.imageDataVersion)
    WhatsAppSoundUpdate.refresh(context, "2.26.50")
    assertEquals(version + 1, StickerPackStore.getPackById(context, packId)!!.imageDataVersion)
  }

  @Test
  fun setsSwapsAndRemovesASound() {
    val added = addSticker()
    val packId = added.pack.identifier
    val dir = StickerPackStore.packDir(context, packId)
    val before = StickerPackStore.getPackById(context, packId)!!.imageDataVersion

    StickerPackStore.setStickerSound(context, packId, added.entry.fileName, sounds.opus(3.0))
    val first = entry(packId, added.entry.fileName).soundFile!!
    assertTrue(first.endsWith(".opus"))
    assertTrue(File(dir, first).isFile)
    assertTrue(StickerPackStore.getPackById(context, packId)!!.imageDataVersion > before)
    assertEquals(first, servableSoundName(null, dir, first))

    Thread.sleep(2)
    StickerPackStore.setStickerSound(context, packId, added.entry.fileName, sounds.m4a(2.0), "m4a")
    val second = entry(packId, added.entry.fileName).soundFile!!
    assertTrue(second.endsWith(".m4a"))
    assertFalse(File(dir, first).exists())

    StickerPackStore.setStickerSound(context, packId, added.entry.fileName, null)
    assertNull(entry(packId, added.entry.fileName).soundFile)
    assertFalse(File(dir, second).exists())
  }

  @Test
  fun removesAndRestoresWithoutChangingBytesAndBumpsVersion() {
    val added = addSticker()
    val packId = added.pack.identifier
    val name = added.entry.fileName
    val bytes = sounds.opus(2.0)
    StickerPackStore.setStickerSound(context, packId, name, bytes)
    val version = StickerPackStore.getPackById(context, packId)!!.imageDataVersion
    val staged = SoundCalls.stageStickerSound(context, packId, name)!!
    assertArrayEquals(bytes, File(Uri.parse(staged).path!!).readBytes())
    val undo = SoundCalls.removeWithUndo(context, packId, name)!!
    assertNull(entry(packId, name).soundFile)
    val removedVersion = StickerPackStore.getPackById(context, packId)!!.imageDataVersion
    assertTrue(removedVersion > version)
    assertTrue(SoundCalls.restoreRemovedSound(context, packId, name, undo))
    val restored = entry(packId, name).soundFile!!
    assertArrayEquals(bytes, File(StickerPackStore.packDir(context, packId), restored).readBytes())
    assertTrue(StickerPackStore.getPackById(context, packId)!!.imageDataVersion > removedVersion)
    assertFalse(SoundCalls.restoreRemovedSound(context, packId, name, undo))
  }

  @Test
  fun refusesASoundWhatsAppWouldReject() {
    val added = addSticker()
    val packId = added.pack.identifier
    assertThrows(IllegalArgumentException::class.java) {
      StickerPackStore.setStickerSound(context, packId, added.entry.fileName, sounds.opus(11.0))
    }
    assertNull(entry(packId, added.entry.fileName).soundFile)
    val dir = StickerPackStore.packDir(context, packId)
    assertTrue(dir.list()!!.none { it.endsWith(".opus") })
  }

  @Test
  fun deletingTheStickerDeletesItsSound() {
    val added = addSticker()
    val packId = added.pack.identifier
    StickerPackStore.setStickerSound(context, packId, added.entry.fileName, sounds.opus(1.0))
    val sound = entry(packId, added.entry.fileName).soundFile!!
    StickerPackStore.deleteSticker(context, packId, added.entry.fileName, toTrash = false)
    assertFalse(File(StickerPackStore.packDir(context, packId), sound).exists())
  }

  @Test
  fun soundSurvivesStickerTrashAndRestore() {
    val added = addSticker()
    val packId = added.pack.identifier
    val sound = sounds.opus(2.0)
    StickerPackStore.setStickerSound(context, packId, added.entry.fileName, sound)
    StickerPackStore.deleteSticker(context, packId, added.entry.fileName)
    val trash = PackTrash.list(context).first { it.packId == packId && it.fileName == added.entry.fileName }
    val restoredPack = PackTrash.restore(context, trash.id)
    val restored = StickerPackStore.getPackById(context, restoredPack)!!.stickers.single { !it.isPlaceholder }
    val file = File(StickerPackStore.packDir(context, restoredPack), restored.soundFile!!)
    assertTrue(file.readBytes().contentEquals(sound))
  }

  @Test
  fun soundSurvivesPackTrashAndRestore() {
    val added = addSticker()
    val packId = added.pack.identifier
    val sound = sounds.opus(2.0)
    StickerPackStore.setStickerSound(context, packId, added.entry.fileName, sound)
    StickerPackStore.deletePack(context, packId)
    val trash = PackTrash.list(context).single { it.packId == packId }
    val restoredPack = PackTrash.restore(context, trash.id)
    val restored = StickerPackStore.getPackById(context, restoredPack)!!.stickers.single { !it.isPlaceholder }
    assertArrayEquals(sound, File(StickerPackStore.packDir(context, restoredPack), restored.soundFile!!).readBytes())
  }

  @Test
  fun soundSurvivesCopyAndMoveWithoutSharingFiles() {
    val added = addSticker()
    val sourcePack = added.pack.identifier
    val stickerName = added.entry.fileName
    val bitmap = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888)
    try {
      val bytes = ByteArrayOutputStream()
      bitmap.compress(Bitmap.CompressFormat.PNG, 100, bytes)
      added.stickerFile.writeBytes(bytes.toByteArray())
    } finally {
      bitmap.recycle()
    }
    val sound = sounds.opus(2.0)
    StickerPackStore.setStickerSound(context, sourcePack, stickerName, sound)
    val target = StickerPackStore.createCustomPack(context, "Target", false).identifier
    assertEquals(target, StickerShare.copyToPack(context, sourcePack, stickerName, target))
    assertEquals(target, StickerShare.copyToPack(context, sourcePack, stickerName, target))
    StickerPackStore.deleteSticker(context, sourcePack, stickerName, toTrash = false)
    val entries = StickerPackStore.getPackById(context, target)!!.stickers.filterNot { it.isPlaceholder }
    assertEquals(2, entries.size)
    assertEquals(2, entries.map { it.soundFile }.distinct().size)
    for (entry in entries) {
      assertArrayEquals(sound, File(StickerPackStore.packDir(context, target), entry.soundFile!!).readBytes())
    }
  }

  @Test
  fun failedSoundCopyDoesNotReplaceExistingSticker() {
    val added = addSticker()
    val sound = sounds.opus(2.0)
    StickerPackStore.setStickerSound(context, added.pack.identifier, added.entry.fileName, sound)
    val preview = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888)
    try {
      assertThrows(IllegalArgumentException::class.java) {
        StickerPackStore.addEncodedSticker(
          context,
          byteArrayOf(2, 3),
          preview,
          false,
          emptyList(),
          preferredPackId = added.pack.identifier,
          replaceFileName = added.entry.fileName,
          sourceSound = File(context.cacheDir, "missing.opus"),
        )
      }
    } finally {
      preview.recycle()
    }
    val original = entry(added.pack.identifier, added.entry.fileName)
    assertArrayEquals(sound, File(added.stickerFile.parentFile!!, original.soundFile!!).readBytes())
  }

  @Test
  fun vanishedOrBrokenSoundIsNotServed() {
    val added = addSticker()
    val packId = added.pack.identifier
    val dir = StickerPackStore.packDir(context, packId)
    StickerPackStore.setStickerSound(context, packId, added.entry.fileName, sounds.opus(1.0))
    val sound = entry(packId, added.entry.fileName).soundFile!!

    File(dir, sound).writeBytes(byteArrayOf(9, 9, 9))
    File(dir, sound).setLastModified(System.currentTimeMillis() + 5_000)
    assertEquals("", servableSoundName(null, dir, sound))

    File(dir, sound).delete()
    assertEquals("", servableSoundName(null, dir, sound))
    // The next load repairs the index: the sticker stays, without sound.
    assertNull(entry(packId, added.entry.fileName).soundFile)
  }

  @Test
  fun indexKeepsSoundAndReadsOldEntries() {
    val pack =
      StickerPackStore.PackRecord(
        identifier = "p",
        name = "P",
        publisher = "x",
        trayImageFile = "tray.png",
        animated = false,
        imageDataVersion = 1L,
        addedToWhatsApp = false,
        stickers =
        mutableListOf(
          StickerPackStore.StickerEntry("a.webp", listOf("😀"), false, 3L, 1L, "a_s1.opus", text = "Bin unterwegs"),
          StickerPackStore.StickerEntry("b.webp", listOf("😀"), false, 3L, 1L),
        ),
      )
    val text = PackIndexJson.serialize(listOf(pack))
    assertFalse(text.contains("\"soundFile\": null"))
    val back = PackIndexJson.parse(text).single()
    assertEquals("a_s1.opus", back.stickers[0].soundFile)
    assertNull(back.stickers[1].soundFile)
    assertEquals("Bin unterwegs", back.stickers[0].text)
    assertNull(back.stickers[1].text)

    val old = """{"packs":[{"identifier":"p","name":"P","stickers":[{"fileName":"a.webp","emojis":["😀"]}]}]}"""
    assertNull(PackIndexJson.parse(old).single().stickers.single().soundFile)
  }

  @Test
  fun soundNameBelongsToItsSticker() {
    assertEquals("st_1_2_s5.opus", soundFileNameFor("st_1_2.webp", "OPUS", 5L))
  }

  @Test
  fun mutedPackKeepsItsSoundsAndANewSoundLiftsTheMute() {
    val added = addSticker()
    val packId = added.pack.identifier
    StickerPackStore.setStickerSound(context, packId, added.entry.fileName, sounds.opus(3.0))
    val sound = entry(packId, added.entry.fileName).soundFile!!
    val before = StickerPackStore.getPackById(context, packId)!!.imageDataVersion

    assertTrue(StickerPackStore.setPackSoundsMuted(context, packId, true))
    val muted = StickerPackStore.getPackById(context, packId)!!
    assertTrue(muted.soundsMuted)
    assertEquals(before + 1, muted.imageDataVersion)
    assertEquals(sound, entry(packId, added.entry.fileName).soundFile)

    // Muting twice changes nothing, so WhatsApp is not asked to reload again.
    assertTrue(StickerPackStore.setPackSoundsMuted(context, packId, true))
    assertEquals(before + 1, StickerPackStore.getPackById(context, packId)!!.imageDataVersion)

    Thread.sleep(2)
    StickerPackStore.setStickerSound(context, packId, added.entry.fileName, sounds.opus(2.0))
    assertFalse(StickerPackStore.getPackById(context, packId)!!.soundsMuted)
    assertFalse(StickerPackStore.setPackSoundsMuted(context, "missing", true))
  }

  @Test
  fun indexKeepsTheMuteAndOldPacksAreNotMuted() {
    val pack =
      StickerPackStore.PackRecord("p", "P", "x", "tray.png", false, 1L, false, mutableListOf(), soundsMuted = true)
    val text = PackIndexJson.serialize(listOf(pack))
    assertTrue(PackIndexJson.parse(text).single().soundsMuted)
    assertFalse(PackIndexJson.serialize(listOf(pack.copy(soundsMuted = false))).contains("soundsMuted"))
    val old = """{"packs":[{"identifier":"p","name":"P","stickers":[]}]}"""
    assertFalse(PackIndexJson.parse(old).single().soundsMuted)
  }

  @Test
  fun soundReportListsEverySoundWithItsVerdict() {
    val added = addSticker()
    val packId = added.pack.identifier
    StickerPackStore.setStickerSound(context, packId, added.entry.fileName, sounds.opus(3.0))
    val dir = StickerPackStore.packDir(context, packId)
    val pack = StickerPackStore.getPackById(context, packId)!!
    val name = pack.stickers.first { it.soundFile != null }.soundFile!!

    val report = soundReport(dir, pack, "sticker sound rejected")
    val lines = report.lines()
    assertEquals("WhatsApp validation_error: sticker sound rejected", lines[0])
    assertTrue(lines[1], lines[1].startsWith("$name: opus, ") && lines[1].contains(" ok "))

    File(dir, name).delete()
    assertTrue(soundReport(dir, pack, "x").lines()[1].endsWith("Fehlt"))
  }
}
