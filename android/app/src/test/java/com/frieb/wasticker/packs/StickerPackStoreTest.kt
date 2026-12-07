package com.frieb.wasticker.packs

import android.content.Context
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

/** The pack index must never be lost: atomic save, last good copy, damaged files kept aside. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class StickerPackStoreTest {
  private lateinit var context: Context
  private lateinit var root: File

  private fun index() = File(root, "packs_index.json")

  private fun backup() = File(root, "packs_index.backup.json")

  @Before
  fun setUp() {
    context = RuntimeEnvironment.getApplication()
    root = File(context.filesDir, "sticker_packs")
    root.deleteRecursively()
  }

  @Test
  fun savedPacksLoadAgain() {
    StickerPackStore.createCustomPack(context, "Katzen", animated = false)
    StickerPackStore.createCustomPack(context, "Hunde", animated = true)
    assertEquals(listOf("Katzen", "Hunde"), StickerPackStore.loadPacks(context).map { it.name })
  }

  @Test
  fun keepsThePreviousVersionAsBackup() {
    StickerPackStore.createCustomPack(context, "Katzen", animated = false)
    StickerPackStore.createCustomPack(context, "Hunde", animated = false)
    assertTrue(backup().readText().contains("Katzen"))
    assertTrue(!backup().readText().contains("Hunde"))
  }

  @Test
  fun damagedIndexFallsBackToBackupAndIsKeptAside() {
    StickerPackStore.createCustomPack(context, "Katzen", animated = false)
    StickerPackStore.createCustomPack(context, "Hunde", animated = false)
    index().writeText("{kaputt")

    assertEquals(listOf("Katzen"), StickerPackStore.loadPacks(context).map { it.name })
    assertTrue(damagedFiles().single().readText() == "{kaputt")
  }

  @Test
  fun damagedIndexWithoutBackupIsNeverOverwritten() {
    root.mkdirs()
    index().writeText("{kaputt")

    assertTrue(StickerPackStore.loadPacks(context).isEmpty())
    StickerPackStore.createCustomPack(context, "Neu", animated = false)

    assertEquals("{kaputt", damagedFiles().single().readText())
    assertEquals(listOf("Neu"), StickerPackStore.loadPacks(context).map { it.name })
  }

  @Test
  fun repairOnLoadIsSavedOnce() {
    val pack = StickerPackStore.createCustomPack(context, "Katzen", animated = false)
    val dir = StickerPackStore.packDir(context, pack.identifier)
    File(dir, pack.stickers.first().fileName).delete()

    val first = StickerPackStore.loadPacks(context).single().stickers.map { it.fileName }
    val filesAfterFirst = dir.list()!!.toSet()
    val second = StickerPackStore.loadPacks(context).single().stickers.map { it.fileName }

    assertEquals(3, first.size)
    assertEquals(first, second)
    assertEquals(filesAfterFirst, dir.list()!!.toSet())
  }

  private fun damagedFiles() = root.listFiles()!!.filter { it.name.startsWith("packs_index.damaged-") }

  @Test
  fun numberedPlaceholdersAreDrawnAgainOnce() {
    StickerPackStore.createCustomPack(context, "Katzen", animated = false)
    val pack = StickerPackStore.loadPacks(context).single()
    assertTrue(pack.stickers.all { it.isPlaceholder && it.fileName.startsWith("placeholder2_") })
    // A pack from an older version: its placeholders have the old names.
    val dir = File(root, pack.identifier)
    val first = pack.stickers[0]
    val oldName = "placeholder_1_123.webp"
    File(dir, first.fileName).renameTo(File(dir, oldName))
    pack.stickers[0] = first.copy(fileName = oldName)
    val version = pack.imageDataVersion
    assertTrue(StickerPackStore.ensurePackIntegrity(context, pack))
    assertTrue(pack.stickers[0].fileName.startsWith("placeholder2_"))
    assertTrue(File(dir, pack.stickers[0].fileName).exists())
    assertTrue(!File(dir, oldName).exists())
    assertTrue(pack.imageDataVersion > version)
    // Nothing left to change the second time.
    assertTrue(!StickerPackStore.ensurePackIntegrity(context, pack))
  }
}
