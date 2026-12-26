package com.frieb.wasticker.packs

import android.content.Context
import android.net.Uri
import android.os.Build
import android.util.AtomicFile
import com.frieb.wasticker.StickerContentProvider
import com.frieb.wasticker.StickerWidgets
import com.frieb.wasticker.render.TrayIcons
import com.frieb.wasticker.system.CrashLog
import java.io.File
import java.nio.file.Files
import java.nio.file.StandardCopyOption

/**
 * Manages WhatsApp-compliant rolling sticker packs (3..30 stickers per pack,
 * strictly separating static vs. animated packs, auto-replacing starter placeholders).
 * Pack-level operations live here; sticker-level ones (add, reorder, emojis, delete) in
 * StickerPackStickers.kt, the JSON format of the index in PackIndexJson.kt.
 */
object StickerPackStore {

  private const val ROOT_DIR_NAME = "sticker_packs"
  private const val INDEX_FILE_NAME = "packs_index.json"
  private const val BACKUP_FILE_NAME = "packs_index.backup.json"
  private const val MIN_STICKERS = 3

  /** File names of the calm placeholder picture (older numbered ones started with "placeholder_"). */
  private const val PLACEHOLDER_PREFIX = "placeholder2_"
  const val MAX_STICKERS = 30

  data class StickerEntry(
    val fileName: String,
    val emojis: List<String>,
    val isPlaceholder: Boolean,
    val sizeBytes: Long,
    val createdAt: Long,
    /** Sound file in the pack folder (.opus or .m4a) that WhatsApp plays with this sticker; null = none. */
    val soundFile: String? = null,
    /** The words on the sticker, for its description in WhatsApp ([StickerDescription]); null = none or unknown. */
    val text: String? = null
  )

  data class PackRecord(
    val identifier: String,
    val name: String,
    val publisher: String,
    val trayImageFile: String,
    val animated: Boolean,
    var imageDataVersion: Long,
    var addedToWhatsApp: Boolean,
    val stickers: MutableList<StickerEntry>,
    /** The user chose "Ohne Ton hinzufügen" after WhatsApp refused a sound: serve no sounds. */
    var soundsMuted: Boolean = false,
  )

  data class AddedStickerOutcome(
    val pack: PackRecord,
    val entry: StickerEntry,
    val stickerFile: File
  )

  /** Folder holding every pack (also measured for "Speicherplatz"). */
  fun rootDir(context: Context): File =
    File(context.filesDir, ROOT_DIR_NAME).apply { if (!exists()) mkdirs() }

  fun packDir(context: Context, packId: String): File =
    File(rootDir(context), packId).apply { if (!exists()) mkdirs() }

  private fun indexFile(context: Context): File =
    File(rootDir(context), INDEX_FILE_NAME)

  /**
   * Reads the pack index. A damaged index is never silently replaced by an empty list:
   * it falls back to the last good copy ([BACKUP_FILE_NAME]) and keeps the damaged file aside
   * (reported in the crash log), so a later save cannot wipe all packs.
   */
  @Synchronized
  fun loadPacks(context: Context): MutableList<PackRecord> {
    val index = indexFile(context)
    val backup = File(index.parentFile, BACKUP_FILE_NAME)
    val list = readIndex(index)
      ?: readIndex(backup)?.also { setAsideDamaged(context, index, "Pack-Liste beschädigt, Sicherung geladen") }
      ?: run {
        setAsideDamaged(context, index, "Pack-Liste beschädigt, keine Sicherung")
        return mutableListOf()
      }
    val repaired = list.map { ensurePackIntegrity(context, it) }.any { it }
    if (repaired) savePacks(context, list)
    return list
  }

  /** Parsed index, or null when [file] is missing, empty or damaged. */
  private fun readIndex(file: File): MutableList<PackRecord>? =
    try {
      PackIndexJson.parse(AtomicFile(file).readFully().toString(Charsets.UTF_8))
    } catch (_: Exception) {
      null // missing (FileNotFoundException), empty or damaged
    }

  private fun setAsideDamaged(context: Context, index: File, message: String) {
    if (!index.exists()) return
    val aside = File(index.parentFile, "packs_index.damaged-${System.currentTimeMillis()}.json")
    index.renameTo(aside)
    CrashLog.record(context, "packs", "$message (${aside.name})", null)
  }

  /**
   * Writes the index atomically: the previous version stays as [BACKUP_FILE_NAME], and a crash
   * mid-write leaves either the old or the new file, never none.
   */
  @Synchronized
  internal fun savePacks(context: Context, packs: List<PackRecord>) {
    val bytes = PackIndexJson.serialize(packs).toByteArray(Charsets.UTF_8)
    val target = indexFile(context)
    if (readIndex(target) != null) {
      writeAtomically(File(target.parentFile, BACKUP_FILE_NAME), AtomicFile(target).readFully())
    }
    writeAtomically(target, bytes)
  }

  private fun writeAtomically(file: File, bytes: ByteArray) {
    // AtomicFile.finishWrite can silently leave the old index in place when rename fails.
    // Use a checked atomic move where available, keeping AtomicFile's staging name for recovery.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val staged = File(file.parentFile, "${file.name}.new")
      try {
        staged.outputStream().use { out ->
          out.write(bytes)
          out.fd.sync()
        }
        Files.move(staged.toPath(), file.toPath(), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING)
      } finally {
        staged.delete()
      }
      return
    }

    val atomic = AtomicFile(file)
    val out = atomic.startWrite()
    try {
      out.write(bytes)
      atomic.finishWrite(out)
    } catch (e: Throwable) {
      atomic.failWrite(out)
      throw e
    }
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
        createdAt = now + i,
        soundFile = copyStickerSound(srcDir, s.soundFile, dir, fn),
        text = s.text,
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

  /** Deletes the pack; it waits 30 days in the "Mülleimer" ([PackTrash]). */
  @Synchronized
  fun deletePack(context: Context, packId: String): List<PackRecord> {
    val packs = loadPacks(context)
    val pack = packs.firstOrNull { it.identifier == packId }
    if (pack != null) {
      packs.remove(pack)
      val dir = packDir(context, packId)
      val staged = PackTrash.stagePack(context, pack, dir)
      DeletedPacks.add(context, packId)
      PackTrash.commitDeletion(staged) { savePacks(context, packs) }
      dir.deleteRecursively()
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
      val fn = "${PLACEHOLDER_PREFIX}${i}_${System.currentTimeMillis()}.webp"
      val pf = File(dir, fn)
      TrayIcons.generatePlaceholderWebp(pf, animated)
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

  /** Repairs [pack] in place (tray icon, vanished files, at least 3 stickers); true when anything changed. */
  internal fun ensurePackIntegrity(context: Context, pack: PackRecord): Boolean {
    var changed = false
    val dir = packDir(context, pack.identifier)
    val trayFile = File(dir, pack.trayImageFile)
    if (!trayFile.exists()) {
      TrayIcons.generateDefaultTrayIconPng(trayFile, pack.animated)
      changed = true
    }

    // Remove entries whose files vanished
    if (pack.stickers.removeAll { !File(dir, it.fileName).exists() }) changed = true

    // Forget sounds whose files vanished (the sticker stays, without sound)
    for ((i, entry) in pack.stickers.withIndex()) {
      val sound = entry.soundFile ?: continue
      if (File(dir, sound).exists()) continue
      pack.stickers[i] = entry.copy(soundFile = null)
      pack.imageDataVersion += 1L
      changed = true
    }

    // Placeholders from before the calm picture (numbered "#1", "#2") are drawn again once.
    for ((i, entry) in pack.stickers.withIndex()) {
      if (!entry.isPlaceholder || entry.fileName.startsWith(PLACEHOLDER_PREFIX)) continue
      val fn = "${PLACEHOLDER_PREFIX}${i + 1}_${System.nanoTime()}.webp"
      val pf = File(dir, fn)
      TrayIcons.generatePlaceholderWebp(pf, pack.animated)
      File(dir, entry.fileName).delete()
      pack.stickers[i] = entry.copy(fileName = fn, sizeBytes = pf.length())
      pack.imageDataVersion += 1L
      changed = true
    }

    // Top up to MIN_STICKERS (3) so WhatsApp never rejects the pack
    var nextPlaceholderIdx = 1
    while (pack.stickers.size < MIN_STICKERS) {
      val fn = "${PLACEHOLDER_PREFIX}${nextPlaceholderIdx}_${System.nanoTime()}.webp"
      val pf = File(dir, fn)
      TrayIcons.generatePlaceholderWebp(pf, pack.animated)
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
      changed = true
    }
    return changed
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
