package com.frieb.wasticker

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/**
 * Manages WhatsApp-compliant rolling sticker packs (3..30 stickers per pack,
 * strictly separating static vs. animated packs, auto-replacing starter placeholders).
 */
object StickerPackStore {

  private const val ROOT_DIR_NAME = "sticker_packs"
  private const val INDEX_FILE_NAME = "packs_index.json"
  private const val MIN_STICKERS = 3
  private const val MAX_STICKERS = 30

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
      val root = JSONObject(file.readText(Charsets.UTF_8))
      val arr = root.optJSONArray("packs") ?: JSONArray()
      val list = mutableListOf<PackRecord>()
      for (i in 0 until arr.length()) {
        val obj = arr.getJSONObject(i)
        val stickersJson = obj.optJSONArray("stickers") ?: JSONArray()
        val stickers = mutableListOf<StickerEntry>()
        for (j in 0 until stickersJson.length()) {
          val s = stickersJson.getJSONObject(j)
          val emArr = s.optJSONArray("emojis") ?: JSONArray()
          val emList = mutableListOf<String>()
          for (k in 0 until emArr.length()) {
            emList.add(emArr.getString(k))
          }
          if (emList.isEmpty()) emList.add("😂")
          stickers.add(
            StickerEntry(
              fileName = s.getString("fileName"),
              emojis = emList.take(3),
              isPlaceholder = s.optBoolean("isPlaceholder", false),
              sizeBytes = s.optLong("sizeBytes", 0L),
              createdAt = s.optLong("createdAt", 0L)
            )
          )
        }
        val pack = PackRecord(
          identifier = obj.getString("identifier"),
          name = obj.getString("name"),
          publisher = obj.optString("publisher", "Instant Sticker"),
          trayImageFile = obj.optString("trayImageFile", "tray.png"),
          animated = obj.optBoolean("animated", false),
          imageDataVersion = obj.optLong("imageDataVersion", 1L),
          addedToWhatsApp = obj.optBoolean("addedToWhatsApp", false),
          stickers = stickers
        )
        ensurePackIntegrity(context, pack)
        list.add(pack)
      }
      list
    } catch (_: Exception) {
      mutableListOf()
    }
  }

  @Synchronized
  private fun savePacks(context: Context, packs: List<PackRecord>) {
    val arr = JSONArray()
    for (p in packs) {
      val stArr = JSONArray()
      for (s in p.stickers) {
        val emArr = JSONArray()
        s.emojis.take(3).forEach { emArr.put(it) }
        stArr.put(
          JSONObject().apply {
            put("fileName", s.fileName)
            put("emojis", emArr)
            put("isPlaceholder", s.isPlaceholder)
            put("sizeBytes", s.sizeBytes)
            put("createdAt", s.createdAt)
          }
        )
      }
      arr.put(
        JSONObject().apply {
          put("identifier", p.identifier)
          put("name", p.name)
          put("publisher", p.publisher)
          put("trayImageFile", p.trayImageFile)
          put("animated", p.animated)
          put("imageDataVersion", p.imageDataVersion)
          put("addedToWhatsApp", p.addedToWhatsApp)
          put("stickers", stArr)
        }
      )
    }
    val root = JSONObject().put("packs", arr)
    val target = indexFile(context)
    val tmp = File(target.parentFile, "$INDEX_FILE_NAME.tmp")
    tmp.writeText(root.toString(2), Charsets.UTF_8)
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

  @Synchronized
  fun addEncodedSticker(
    context: Context,
    stickerBytes: ByteArray,
    preview512: Bitmap,
    animated: Boolean,
    emojis: List<String>,
    preferredPackId: String? = null,
    /** "Pack voll": put the new sticker in place of this one in [preferredPackId]. */
    replaceFileName: String? = null
  ): AddedStickerOutcome {
    val packs = loadPacks(context)

    val replacePack = if (!replaceFileName.isNullOrBlank() && !preferredPackId.isNullOrBlank()) {
      packs.firstOrNull { p ->
        p.identifier == preferredPackId &&
          p.animated == animated &&
          p.stickers.any { !it.isPlaceholder && it.fileName == replaceFileName }
      }
    } else null

    // 1. Try user-selected target pack if compatible and has room (< 30 real stickers)
    var targetPack = if (replacePack != null) {
      replacePack
    } else if (!preferredPackId.isNullOrBlank()) {
      packs.firstOrNull { p ->
        p.identifier == preferredPackId &&
          p.animated == animated &&
          p.stickers.count { !it.isPlaceholder } < MAX_STICKERS
      }
    } else null

    // 2. Otherwise find latest pack of matching static/animated type with room
    if (targetPack == null) {
      targetPack = packs.lastOrNull { p ->
        p.animated == animated && p.stickers.count { !it.isPlaceholder } < MAX_STICKERS
      }
    }

    if (targetPack == null) {
      val nextNum = packs.count { it.animated == animated } + 1
      val id = if (animated) "schnell_gifs_$nextNum" else "schnell_sticker_$nextNum"
      val baseName = if (animated) "Schnell-GIFs" else "Schnell-Sticker"
      val displayName = if (nextNum == 1) baseName else "$baseName #$nextNum"
      targetPack = createFreshSeededPack(context, id, displayName, animated)
      packs.add(targetPack)
    }

    val dir = packDir(context, targetPack.identifier)
    val now = System.currentTimeMillis()
    val fileName = "st_${now}_${(100..999).random()}.webp"
    val stickerFile = File(dir, fileName)
    stickerFile.writeBytes(stickerBytes)

    val cleanEmojis = emojis.filter { it.isNotBlank() }.take(3).ifEmpty { listOf("😂") }
    val newEntry = StickerEntry(
      fileName = fileName,
      emojis = cleanEmojis,
      isPlaceholder = false,
      sizeBytes = stickerBytes.size.toLong(),
      createdAt = now
    )

    val hadNoRealBefore = targetPack.stickers.none { !it.isPlaceholder }
    val replaceIdx = if (replacePack != null) {
      targetPack.stickers.indexOfFirst { it.fileName == replaceFileName }
    } else -1
    val placeholderIdx = targetPack.stickers.indexOfFirst { it.isPlaceholder }
    if (replaceIdx >= 0) {
      val removed = targetPack.stickers.removeAt(replaceIdx)
      File(dir, removed.fileName).delete()
      targetPack.stickers.add(replaceIdx, newEntry)
    } else if (placeholderIdx >= 0) {
      val removed = targetPack.stickers.removeAt(placeholderIdx)
      File(dir, removed.fileName).delete()
      // Insert real sticker before remaining placeholders
      val insertAt = targetPack.stickers.indexOfFirst { it.isPlaceholder }
        .let { if (it < 0) targetPack.stickers.size else it }
      targetPack.stickers.add(insertAt, newEntry)
    } else if (targetPack.stickers.size < MAX_STICKERS) {
      targetPack.stickers.add(newEntry)
    }

    if (hadNoRealBefore) {
      val trayFile = File(dir, targetPack.trayImageFile)
      TrayIcons.generateTrayIconPng(preview512, trayFile)
    }

    targetPack.imageDataVersion += 1L
    ensurePackIntegrity(context, targetPack)
    savePacks(context, packs)
    notifyProviderChanged(context, targetPack.identifier)

    return AddedStickerOutcome(
      pack = targetPack,
      entry = newEntry,
      stickerFile = stickerFile
    )
  }

  /** "Bearbeiten": replaces a sticker's emoji tags (1–3, WhatsApp search uses them). */
  @Synchronized
  fun setStickerEmojis(context: Context, packId: String, fileName: String, emojis: List<String>): List<PackRecord> {
    val packs = loadPacks(context)
    val pack = packs.firstOrNull { it.identifier == packId } ?: return packs
    val idx = pack.stickers.indexOfFirst { it.fileName == fileName && !it.isPlaceholder }
    if (idx >= 0) {
      pack.stickers[idx] = pack.stickers[idx].copy(emojis = cleanEmojis(emojis))
      pack.imageDataVersion += 1L
      savePacks(context, packs)
      notifyProviderChanged(context, pack.identifier)
    }
    return packs
  }

  /** 1–3 non-blank emojis; WhatsApp needs at least one. */
  fun cleanEmojis(emojis: List<String>): List<String> =
    emojis.map { it.trim() }.filter { it.isNotEmpty() }.distinct().take(3).ifEmpty { listOf("😂") }

  /**
   * New order of a pack's entries: real stickers as in [fileNames] (unknown names are ignored,
   * real ones missing from it keep their relative order after them), placeholders last.
   */
  fun <T> orderedEntries(
    entries: List<T>,
    fileNames: List<String>,
    name: (T) -> String,
    isPlaceholder: (T) -> Boolean
  ): List<T> {
    val real = entries.filterNot(isPlaceholder)
    val byName = real.associateBy(name)
    val named = fileNames.distinct().mapNotNull { byName[it] }
    val rest = real.filterNot { it in named }
    return named + rest + entries.filter(isPlaceholder)
  }

  /** "Reihenfolge": puts the pack's stickers in this order; WhatsApp shows it after an update. */
  @Synchronized
  fun reorderStickers(context: Context, packId: String, fileNames: List<String>): List<PackRecord> {
    val packs = loadPacks(context)
    val pack = packs.firstOrNull { it.identifier == packId } ?: return packs
    val next = orderedEntries(pack.stickers, fileNames, { it.fileName }, { it.isPlaceholder })
    if (next != pack.stickers) {
      pack.stickers.clear()
      pack.stickers.addAll(next)
      pack.imageDataVersion += 1L
      savePacks(context, packs)
      notifyProviderChanged(context, pack.identifier)
    }
    return packs
  }

  @Synchronized
  fun deleteSticker(context: Context, packId: String, fileName: String): List<PackRecord> {
    val packs = loadPacks(context)
    val pack = packs.firstOrNull { it.identifier == packId } ?: return packs
    val dir = packDir(context, pack.identifier)
    val idx = pack.stickers.indexOfFirst { it.fileName == fileName }
    if (idx >= 0) {
      val removed = pack.stickers.removeAt(idx)
      File(dir, removed.fileName).delete()
      ensurePackIntegrity(context, pack)
      pack.imageDataVersion += 1L
      savePacks(context, packs)
      notifyProviderChanged(context, pack.identifier)
    }
    return packs
  }

  private fun createFreshSeededPack(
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

  private fun ensurePackIntegrity(context: Context, pack: PackRecord) {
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

  private fun notifyProviderChanged(context: Context, packId: String) {
    StickerWidgets.updateAll(context)
    try {
      val authority = StickerContentProvider.AUTHORITY
      context.contentResolver.notifyChange(Uri.parse("content://$authority/metadata"), null)
      context.contentResolver.notifyChange(Uri.parse("content://$authority/metadata/$packId"), null)
      context.contentResolver.notifyChange(Uri.parse("content://$authority/stickers/$packId"), null)
    } catch (_: Exception) {}
  }
}
