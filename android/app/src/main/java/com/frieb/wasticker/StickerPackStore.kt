package com.frieb.wasticker

import android.content.Context
import android.net.Uri
import java.io.File

/**
 * Manages WhatsApp-compliant rolling sticker packs (3..30 stickers per pack,
 * strictly separating static vs. animated packs, auto-replacing starter placeholders).
 * Pack-level operations live here; sticker-level ones (add, reorder, emojis, delete) in
 * StickerPackStickers.kt, the JSON format of the index in PackIndexJson.kt.
 */
object StickerPackStore {

  private const val ROOT_DIR_NAME = "sticker_packs"
  private const val INDEX_FILE_NAME = "packs_index.json"
  private const val MIN_STICKERS = 3
  const val MAX_STICKERS = 30

  data class StickerEntry(
    val fileName: String,
    val emojis: List<String>,
    val isPlaceholder: Boolean,
    val sizeBytes: Long,
    val createdAt: Long
  )

  data class PackRecord(
    val identifier: String,
    val name: String,
    val publisher: String,
    val trayImageFile: String,
    val animated: Boolean,
    var imageDataVersion: Long,
    var addedToWhatsApp: Boolean,
    val stickers: MutableList<StickerEntry>
  )

  data class AddedStickerOutcome(
    val pack: PackRecord,
    val entry: StickerEntry,
    val stickerFile: File
  )

  private fun rootDir(context: Context): File =
    File(context.filesDir, ROOT_DIR_NAME).apply { if (!exists()) mkdirs() }

  fun packDir(context: Context, packId: String): File =
    File(rootDir(context), packId).apply { if (!exists()) mkdirs() }

  private fun indexFile(context: Context): File =
    File(rootDir(context), INDEX_FILE_NAME)

  @Synchronized
  fun loadPacks(context: Context): MutableList<PackRecord> {
    val file = indexFile(context)
    if (!file.exists()) return mutableListOf()
    return try {
      val list = PackIndexJson.parse(file.readText(Charsets.UTF_8))
      list.forEach { ensurePackIntegrity(context, it) }
      list
    } catch (_: Exception) {
      mutableListOf()
    }
  }

  @Synchronized
  internal fun savePacks(context: Context, packs: List<PackRecord>) {
    val text = PackIndexJson.serialize(packs)
    val target = indexFile(context)
    val tmp = File(target.parentFile, "$INDEX_FILE_NAME.tmp")
    tmp.writeText(text, Charsets.UTF_8)
    if (target.exists()) target.delete()
    tmp.renameTo(target)
  }

  @Synchronized
  fun getPackById(context: Context, packId: String): PackRecord? =
    loadPacks(context).firstOrNull { it.identifier == packId }

  @Synchronized
  fun markPackAddedToWhatsApp(context: Context, packId: String) {
    val packs = loadPacks(context)
    val found = packs.firstOrNull { it.identifier == packId } ?: return
    found.addedToWhatsApp = true
    savePacks(context, packs)
  }

  @Synchronized
  fun createCustomPack(context: Context, name: String, animated: Boolean): PackRecord {
    val packs = loadPacks(context)
    val cleanName = name.trim().ifBlank { if (animated) "Meine GIFs" else "Meine Sticker" }.take(32)
    val id = "pack_${if (animated) "gif" else "img"}_${System.currentTimeMillis()}"
    val pack = createFreshSeededPack(context, id, cleanName, animated)
    packs.add(pack)
    savePacks(context, packs)
    notifyProviderChanged(context, pack.identifier)
    return pack
  }

  @Synchronized
  fun renamePack(context: Context, packId: String, newName: String): List<PackRecord> {
    val packs = loadPacks(context)
    val pack = packs.firstOrNull { it.identifier == packId } ?: return packs
    val cleanName = newName.trim().take(32)
    if (cleanName.isNotBlank()) {
      val idx = packs.indexOf(pack)
      packs[idx] = pack.copy(name = cleanName, imageDataVersion = pack.imageDataVersion + 1L)
      savePacks(context, packs)
      notifyProviderChanged(context, packId)
    }
    return packs
  }

  @Synchronized
  fun setPackTrayIconFromSticker(
    context: Context,
    packId: String,
    stickerFileName: String
  ): List<PackRecord> {
    val packs = loadPacks(context)
    val pack = packs.firstOrNull { it.identifier == packId } ?: return packs
    val dir = packDir(context, pack.identifier)
    val stickerFile = File(dir, stickerFileName)
    if (stickerFile.exists()) {
      val bmp = android.graphics.BitmapFactory.decodeFile(stickerFile.absolutePath)
      if (bmp != null) {
        val trayFile = File(dir, pack.trayImageFile)
        TrayIcons.generateTrayIconPng(bmp, trayFile)
        bmp.recycle()
        pack.imageDataVersion += 1L
        savePacks(context, packs)
        notifyProviderChanged(context, pack.identifier)
      }
    }
    return packs
  }

  /**
   * "Pack empfangen": creates a new pack from a validated [PackArchive] whose files lie in [srcDir].
   * Returns the new pack's identifier.
   */
  @Synchronized
  fun importPack(context: Context, manifest: PackArchive.Manifest, srcDir: File): String {
    val packs = loadPacks(context)
    val now = System.currentTimeMillis()
    // Unique even when a backup imports several packs within one millisecond.
    val baseId = "pack_${if (manifest.animated) "gif" else "img"}_$now"
    var id = baseId
    var suffix = 2
    while (packs.any { it.identifier == id }) id = "${baseId}_${suffix++}"
    val dir = packDir(context, id)
    val entries = manifest.stickers.mapIndexed { i, s ->
      val fn = "sticker_${now}_$i.webp"
      val out = File(srcDir, s.fileName).copyTo(File(dir, fn), overwrite = true)
      StickerEntry(
        fileName = fn,
        emojis = s.emojis.ifEmpty { listOf("😂") },
        isPlaceholder = false,
        sizeBytes = out.length(),
        createdAt = now + i
      )
    }
    val trayFile = File(dir, "tray.png")
    val trayIn = manifest.tray?.let { File(srcDir, it) }
    if (trayIn != null && trayIn.exists()) {
      trayIn.copyTo(trayFile, overwrite = true)
    } else {
      val bmp = android.graphics.BitmapFactory.decodeFile(File(dir, entries[0].fileName).absolutePath)
      if (bmp != null) {
        TrayIcons.generateTrayIconPng(bmp, trayFile)
        bmp.recycle()
      } else {
        TrayIcons.generateDefaultTrayIconPng(trayFile, manifest.animated)
      }
    }
    val existing = packs.map { it.name }.toSet()
    var name = manifest.name
    var n = 2
    while (name in existing) name = "${manifest.name.take(29)} ${n++}"
    packs.add(
      PackRecord(
        identifier = id,
        name = name,
        publisher = "Instant Sticker",
        trayImageFile = "tray.png",
        animated = manifest.animated,
        imageDataVersion = 1L,
        addedToWhatsApp = false,
        stickers = entries.toMutableList()
      )
    )
    savePacks(context, packs)
    notifyProviderChanged(context, id)
    return id
  }

  @Synchronized
  fun deletePack(context: Context, packId: String): List<PackRecord> {
    val packs = loadPacks(context)
    val removed = packs.removeAll { it.identifier == packId }
    if (removed) {
      val dir = packDir(context, packId)
      dir.deleteRecursively()
      savePacks(context, packs)
      notifyProviderChanged(context, packId)
    }
    return packs
  }

  internal fun createFreshSeededPack(
    context: Context,
    id: String,
    name: String,
    animated: Boolean
  ): PackRecord {
    val dir = packDir(context, id)
    val trayFile = File(dir, "tray.png")
    TrayIcons.generateDefaultTrayIconPng(trayFile, animated)

    val placeholders = mutableListOf<StickerEntry>()
    for (i in 1..MIN_STICKERS) {
      val fn = "placeholder_${i}_${System.currentTimeMillis()}.webp"
      val pf = File(dir, fn)
      TrayIcons.generatePlaceholderWebp(pf, i, animated)
      placeholders.add(
        StickerEntry(
          fileName = fn,
          emojis = listOf("✨"),
          isPlaceholder = true,
          sizeBytes = pf.length(),
          createdAt = System.currentTimeMillis()
        )
      )
    }

    return PackRecord(
      identifier = id,
      name = name,
      publisher = "Instant Sticker",
      trayImageFile = "tray.png",
      animated = animated,
      imageDataVersion = 1L,
      addedToWhatsApp = false,
      stickers = placeholders
    )
  }

  internal fun ensurePackIntegrity(context: Context, pack: PackRecord) {
    val dir = packDir(context, pack.identifier)
    val trayFile = File(dir, pack.trayImageFile)
    if (!trayFile.exists()) {
      TrayIcons.generateDefaultTrayIconPng(trayFile, pack.animated)
    }

    // Remove entries whose files vanished
    pack.stickers.removeAll { !File(dir, it.fileName).exists() }

    // Top up to MIN_STICKERS (3) so WhatsApp never rejects the pack
    var nextPlaceholderIdx = 1
    while (pack.stickers.size < MIN_STICKERS) {
      val fn = "placeholder_${nextPlaceholderIdx}_${System.nanoTime()}.webp"
      val pf = File(dir, fn)
      TrayIcons.generatePlaceholderWebp(pf, nextPlaceholderIdx, pack.animated)
      pack.stickers.add(
        StickerEntry(
          fileName = fn,
          emojis = listOf("✨"),
          isPlaceholder = true,
          sizeBytes = pf.length(),
          createdAt = System.currentTimeMillis()
        )
      )
      nextPlaceholderIdx++
    }
  }

  internal fun notifyProviderChanged(context: Context, packId: String) {
    StickerWidgets.updateAll(context)
    try {
      val authority = StickerContentProvider.AUTHORITY
      context.contentResolver.notifyChange(Uri.parse("content://$authority/metadata"), null)
      context.contentResolver.notifyChange(Uri.parse("content://$authority/metadata/$packId"), null)
      context.contentResolver.notifyChange(Uri.parse("content://$authority/stickers/$packId"), null)
    } catch (_: Exception) {}
  }
}
