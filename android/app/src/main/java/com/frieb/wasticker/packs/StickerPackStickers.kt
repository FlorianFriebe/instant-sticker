package com.frieb.wasticker.packs

import android.content.Context
import android.graphics.Bitmap
import com.frieb.wasticker.packs.StickerPackStore.AddedStickerOutcome
import com.frieb.wasticker.packs.StickerPackStore.MAX_STICKERS
import com.frieb.wasticker.packs.StickerPackStore.PackRecord
import com.frieb.wasticker.packs.StickerPackStore.StickerEntry
import com.frieb.wasticker.render.TrayIcons
import java.io.File

// Sticker-level operations of StickerPackStore (add, emojis, order, delete). Extensions on the object,
// so callers keep writing StickerPackStore.addEncodedSticker(...); the locked ones take the same lock
// (the StickerPackStore object) as its @Synchronized members.

fun StickerPackStore.addEncodedSticker(
  context: Context,
  stickerBytes: ByteArray,
  preview512: Bitmap,
  animated: Boolean,
  emojis: List<String>,
  preferredPackId: String? = null,
  /** "Pack voll": put the new sticker in place of this one in [preferredPackId]. */
  replaceFileName: String? = null,
  /** Stage optional companion data and return its cleanup if the index write fails. */
  stageCompanion: (packId: String, fileName: String) -> (() -> Unit)? = { _, _ -> null },
  /** Last cancellation check, after taking the index lock and before making changes. */
  beforeWrite: () -> Unit = {},
  /** Optional validated sound copied in the same transaction as the sticker. */
  sourceSound: File? = null,
  /** The words on the sticker, read out in WhatsApp ([StickerDescription]). */
  text: String? = null,
): AddedStickerOutcome = synchronized(this) {
  beforeWrite()
  val packs = loadPacks(context)

  val replacePack = if (!replaceFileName.isNullOrBlank() && !preferredPackId.isNullOrBlank()) {
    packs.firstOrNull { p ->
      p.identifier == preferredPackId &&
        p.animated == animated &&
        p.stickers.any { !it.isPlaceholder && it.fileName == replaceFileName }
    }
  } else {
    null
  }

  // 1. Try user-selected target pack if compatible and has room (< 30 real stickers)
  var targetPack = if (replacePack != null) {
    replacePack
  } else if (!preferredPackId.isNullOrBlank()) {
    packs.firstOrNull { p ->
      p.identifier == preferredPackId &&
        p.animated == animated &&
        p.stickers.count { !it.isPlaceholder } < MAX_STICKERS
    }
  } else {
    null
  }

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
  val stickerFile = File.createTempFile("st_${now}_", ".webp", dir)
  val fileName = stickerFile.name
  var obsolete: File? = null
  var obsoleteSound: File? = null
  var discardCompanion: (() -> Unit)? = null
  var newSound: String? = null
  val newEntry: StickerEntry
  try {
    stickerFile.writeBytes(stickerBytes)
    discardCompanion = stageCompanion(targetPack.identifier, fileName)
    newSound = sourceSound?.let {
      requireNotNull(copyStickerSound(it.parentFile!!, it.name, dir, fileName)) { "Ton-Datei ungültig oder fehlt." }
    }

    val cleanEmojis = emojis.filter { it.isNotBlank() }.take(3).ifEmpty { listOf("😂") }
    newEntry = StickerEntry(
      fileName = fileName,
      emojis = cleanEmojis,
      isPlaceholder = false,
      sizeBytes = stickerBytes.size.toLong(),
      createdAt = now,
      soundFile = newSound,
      text = text,
    )

    val hadNoRealBefore = targetPack.stickers.none { !it.isPlaceholder }
    val replaceIdx = if (replacePack != null) {
      targetPack.stickers.indexOfFirst { it.fileName == replaceFileName }
    } else {
      -1
    }
    val placeholderIdx = targetPack.stickers.indexOfFirst { it.isPlaceholder }
    if (replaceIdx >= 0) {
      val removed = targetPack.stickers.removeAt(replaceIdx)
      obsolete = File(dir, removed.fileName)
      obsoleteSound = removed.soundFile?.let { File(dir, it) }
      targetPack.stickers.add(replaceIdx, newEntry)
    } else if (placeholderIdx >= 0) {
      val removed = targetPack.stickers.removeAt(placeholderIdx)
      obsolete = File(dir, removed.fileName)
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
  } catch (e: Throwable) {
    stickerFile.delete()
    newSound?.let { File(dir, it).delete() }
    discardCompanion?.invoke()
    throw e
  }
  obsolete?.delete()
  obsoleteSound?.delete()
  notifyProviderChanged(context, targetPack.identifier)

  return@synchronized AddedStickerOutcome(
    pack = targetPack,
    entry = newEntry,
    stickerFile = stickerFile
  )
}

/** "Bearbeiten": replaces a sticker's emoji tags (1–3, WhatsApp search uses them). */
fun StickerPackStore.setStickerEmojis(
  context: Context,
  packId: String,
  fileName: String,
  emojis: List<String>
): List<PackRecord> = synchronized(this) {
  val packs = loadPacks(context)
  val pack = packs.firstOrNull { it.identifier == packId } ?: return@synchronized packs
  val idx = pack.stickers.indexOfFirst { it.fileName == fileName && !it.isPlaceholder }
  if (idx >= 0) {
    pack.stickers[idx] = pack.stickers[idx].copy(emojis = cleanEmojis(emojis))
    pack.imageDataVersion += 1L
    savePacks(context, packs)
    notifyProviderChanged(context, pack.identifier)
  }
  return@synchronized packs
}

/** 1–3 non-blank emojis; WhatsApp needs at least one. */
fun StickerPackStore.cleanEmojis(emojis: List<String>): List<String> =
  emojis.map { it.trim() }.filter { it.isNotEmpty() }.distinct().take(3).ifEmpty { listOf("😂") }

/**
 * New order of a pack's entries: real stickers as in [fileNames] (unknown names are ignored,
 * real ones missing from it keep their relative order after them), placeholders last.
 */
fun <T> StickerPackStore.orderedEntries(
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
fun StickerPackStore.reorderStickers(
  context: Context,
  packId: String,
  fileNames: List<String>
): List<PackRecord> = synchronized(this) {
  val packs = loadPacks(context)
  val pack = packs.firstOrNull { it.identifier == packId } ?: return@synchronized packs
  val next = orderedEntries(pack.stickers, fileNames, { it.fileName }, { it.isPlaceholder })
  if (next != pack.stickers) {
    pack.stickers.clear()
    pack.stickers.addAll(next)
    pack.imageDataVersion += 1L
    savePacks(context, packs)
    notifyProviderChanged(context, pack.identifier)
  }
  return@synchronized packs
}

/** Deletes a sticker; it waits 30 days in the "Mülleimer" unless [toTrash] is false (Express-Magnet "Rückgängig"). */
fun StickerPackStore.deleteSticker(
  context: Context,
  packId: String,
  fileName: String,
  toTrash: Boolean = true
): List<PackRecord> = synchronized(this) {
  val packs = loadPacks(context)
  val pack = packs.firstOrNull { it.identifier == packId } ?: return@synchronized packs
  val dir = packDir(context, pack.identifier)
  val idx = pack.stickers.indexOfFirst { it.fileName == fileName }
  if (idx >= 0) {
    val removed = pack.stickers.removeAt(idx)
    val file = File(dir, removed.fileName)
    val staged = if (toTrash) PackTrash.stageSticker(context, pack, removed, file) else null
    PackTrash.commitDeletion(staged) {
      ensurePackIntegrity(context, pack)
      pack.imageDataVersion += 1L
      savePacks(context, packs)
    }
    file.delete()
    removed.soundFile?.let { File(dir, it).delete() }
    notifyProviderChanged(context, pack.identifier)
  }
  return@synchronized packs
}
