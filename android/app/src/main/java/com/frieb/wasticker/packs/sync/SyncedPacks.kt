package com.frieb.wasticker.packs.sync

import android.content.Context
import com.frieb.wasticker.packs.PackArchive
import com.frieb.wasticker.packs.PackShare
import com.frieb.wasticker.packs.PackTrash
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.StickerPackStore.PackRecord
import com.frieb.wasticker.packs.StickerPackStore.StickerEntry
import com.frieb.wasticker.packs.servableSoundName
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.util.UUID

/**
 * Google-Drive-Sync, the device side: fingerprints of the local packs, a pack as pack file for
 * the upload, and writing a downloaded pack under the same identifier. Fingerprints depend on
 * sticker data and order, so local file names may differ. Packs without stickers are not synced.
 */
internal object SyncedPacks {
  fun syncable(context: Context): List<PackRecord> =
    StickerPackStore.loadPacks(context).filter { p -> p.stickers.any { !it.isPlaceholder } }

  fun fingerprint(context: Context, pack: PackRecord): String {
    val dir = StickerPackStore.packDir(context, pack.identifier)
    val stickers = pack.stickers.filter { !it.isPlaceholder }.map { s ->
      SyncIndex.Sticker(
        File(dir, s.fileName).let { if (it.exists()) it.readBytes() else ByteArray(0) },
        s.emojis,
        servableSoundName(context, dir, s.soundFile).ifEmpty { null }?.let { File(dir, it).readBytes() },
      )
    }
    return SyncIndex.fingerprint(pack.name, pack.animated, stickers)
  }

  fun fingerprintOf(contents: PackArchive.Contents): String =
    SyncIndex.fingerprint(
      contents.manifest.name,
      contents.manifest.animated,
      contents.manifest.stickers.map {
        SyncIndex.Sticker(
          contents.files[it.fileName] ?: ByteArray(0),
          it.emojis,
          it.soundFile?.let(contents.files::get)
        )
      },
    )

  fun packFile(context: Context, pack: PackRecord): ByteArray =
    ByteArrayOutputStream().also { PackShare.writePackFile(context, pack, true, it) }.toByteArray()

  /** Folder inside a pack where a downloaded version is written in full before it replaces the old one. */
  const val STAGING = ".sync-staging"

  /**
   * Writes [contents] as pack [id] (replacing it when it exists); [name] overrides the pack name.
   * Stage the download and publish its index before removing old files. Conflicting file names
   * are assigned fresh names, so readers and saved editor projects keep their original bytes.
   * Returns the local file name of each archived sticker.
   */
  fun put(
    context: Context,
    id: String,
    contents: PackArchive.Contents,
    name: String = contents.manifest.name,
  ): Map<String, String> = synchronized(StickerPackStore) {
    val packs = StickerPackStore.loadPacks(context)
    val old = packs.firstOrNull { it.identifier == id }
    val dir = StickerPackStore.packDir(context, id)
    val staging = File(dir, STAGING)
    staging.deleteRecursively()
    val tray = contents.manifest.tray?.let { contents.files[it] }
    val installed = mutableListOf<File>()
    val trash = mutableListOf<File>()
    val names = mutableMapOf<String, String>()
    val oldNames = old?.stickers.orEmpty().flatMap { listOfNotNull(it.fileName, it.soundFile) } +
      listOfNotNull(old?.trayImageFile)
    val now = System.currentTimeMillis()

    fun install(name: String, bytes: ByteArray): File {
      val existing = File(dir, name)
      if (existing.isFile && existing.length() == bytes.size.toLong() && existing.readBytes().contentEquals(bytes)) {
        return existing
      }
      val useFreshName = existing.exists() || name in oldNames
      val target = if (useFreshName) File(dir, "sync_${UUID.randomUUID()}.${existing.extension}") else existing
      val staged = File(staging, name)
      staged.writeBytes(bytes)
      if (!staged.renameTo(target)) throw IOException("Datei nicht übernommen: $name")
      installed += target
      return target
    }

    try {
      if (!staging.mkdirs()) throw IOException("Sync-Ordner nicht anlegbar.")
      val usedSounds = mutableSetOf<String>()
      val entries = contents.manifest.stickers.mapIndexed { i, sticker ->
        val file = install(sticker.fileName, contents.files.getValue(sticker.fileName))
        names[sticker.fileName] = file.name
        val sound = sticker.soundFile?.let {
          val bytes = contents.files.getValue(it)
          val installedName = install(it, bytes).name
          val unique = if (installedName in usedSounds) {
            install("sync_${UUID.randomUUID()}.${File(it).extension}", bytes).name
          } else {
            installedName
          }
          usedSounds += unique
          unique
        }
        val emojis = sticker.emojis.ifEmpty { listOf("😂") }
        StickerEntry(file.name, emojis, false, file.length(), now + i, sound, sticker.text)
      }
      val trayName = if (tray != null) install("tray.png", tray).name else old?.trayImageFile ?: "tray.png"
      val record = PackRecord(
        identifier = id,
        name = name,
        publisher = old?.publisher ?: "Instant Sticker",
        trayImageFile = trayName,
        animated = contents.manifest.animated,
        imageDataVersion = (old?.imageDataVersion ?: 0L) + 1L,
        addedToWhatsApp = old?.addedToWhatsApp ?: false,
        stickers = entries.toMutableList(),
      )
      val hadTray = File(dir, trayName).exists()
      try {
        StickerPackStore.ensurePackIntegrity(context, record)
      } finally {
        if (!hadTray) installed += File(dir, trayName)
        installed += record.stickers.filter { it.isPlaceholder }.map { File(dir, it.fileName) }
      }
      old?.stickers?.filter { it.fileName !in names.values }?.forEach { sticker ->
        PackTrash.stageSticker(context, old, sticker, File(dir, sticker.fileName))?.let(trash::add)
      }
      val idx = packs.indexOfFirst { it.identifier == id }
      if (idx >= 0) packs[idx] = record else packs.add(record)
      StickerPackStore.savePacks(context, packs)
      val keep = record.stickers.flatMap { listOfNotNull(it.fileName, it.soundFile) }.toSet() + trayName
      (oldNames.toSet() - keep).forEach { File(dir, it).delete() }
    } catch (e: Exception) {
      installed.forEach { it.delete() }
      trash.forEach { it.deleteRecursively() }
      throw e
    } finally {
      staging.deleteRecursively()
    }
    PackTrash.dropReturned(context, id, names.values.toSet())
    StickerPackStore.notifyProviderChanged(context, id)
    names
  }

  /** A fresh identifier for a second pack (stickers that did not fit when merging). */
  fun copyId(context: Context, animated: Boolean): String {
    val ids = StickerPackStore.loadPacks(context).map { it.identifier }.toSet()
    val base = "pack_${if (animated) "gif" else "img"}_${System.currentTimeMillis()}"
    var id = base
    var n = 2
    while (id in ids) id = "${base}_${n++}"
    return id
  }
}
