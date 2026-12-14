package com.frieb.wasticker.packs.sync

import android.content.Context
import com.frieb.wasticker.packs.PackArchive
import com.frieb.wasticker.packs.PackShare
import com.frieb.wasticker.packs.PackTrash
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.StickerPackStore.PackRecord
import com.frieb.wasticker.packs.StickerPackStore.StickerEntry
import java.io.ByteArrayOutputStream
import java.io.File

/**
 * Google-Drive-Sync, the device side: fingerprints of the local packs, a pack as pack file for
 * the upload, and writing a downloaded pack under the SAME identifier and file names, so both
 * devices then have the same fingerprint. Packs without stickers are not synced.
 */
internal object SyncedPacks {
  fun syncable(context: Context): List<PackRecord> =
    StickerPackStore.loadPacks(context).filter { p -> p.stickers.any { !it.isPlaceholder } }

  fun fingerprint(context: Context, pack: PackRecord): String {
    val dir = StickerPackStore.packDir(context, pack.identifier)
    val stickers = pack.stickers.filter { !it.isPlaceholder }.map { s ->
      SyncIndex.Sticker(File(dir, s.fileName).let { if (it.exists()) it.readBytes() else ByteArray(0) }, s.emojis)
    }
    return SyncIndex.fingerprint(pack.name, pack.animated, stickers)
  }

  fun fingerprintOf(contents: PackArchive.Contents): String =
    SyncIndex.fingerprint(
      contents.manifest.name,
      contents.manifest.animated,
      contents.manifest.stickers.map { SyncIndex.Sticker(contents.files[it.fileName] ?: ByteArray(0), it.emojis) },
    )

  fun packFile(context: Context, pack: PackRecord): ByteArray =
    ByteArrayOutputStream().also { PackShare.writePackFile(context, pack, true, it) }.toByteArray()

  /** Folder inside a pack where a downloaded version is written in full before it replaces the old one. */
  const val STAGING = ".sync-staging"

  /**
   * Writes [contents] as pack [id] (replacing it when it exists); [name] overrides the pack name.
   * Every new file is written to [STAGING] first: when that fails (full storage, a broken
   * download) the pack keeps its old stickers untouched. Only then are the files moved into place.
   */
  fun put(context: Context, id: String, contents: PackArchive.Contents, name: String = contents.manifest.name) {
    synchronized(StickerPackStore) {
      val packs = StickerPackStore.loadPacks(context)
      val old = packs.firstOrNull { it.identifier == id }
      val dir = StickerPackStore.packDir(context, id)
      val staging = File(dir, STAGING)
      staging.deleteRecursively()
      val tray = contents.manifest.tray?.let { contents.files[it] }
      try {
        if (!staging.mkdirs()) throw java.io.IOException("Sync-Ordner nicht anlegbar.")
        contents.manifest.stickers.forEach { s ->
          File(staging, s.fileName).writeBytes(contents.files.getValue(s.fileName))
        }
        if (tray != null) File(staging, "tray.png").writeBytes(tray)
      } catch (e: Throwable) {
        staging.deleteRecursively()
        throw e
      }
      // Stickers deleted on the other device go into this device's "Mülleimer" too, before
      // a downloaded file with the same name could replace them.
      val now = System.currentTimeMillis()
      val names = contents.manifest.stickers.map { it.fileName }.toSet()
      old?.stickers?.filter {
        it.fileName !in names
      }?.forEach { PackTrash.putSticker(context, old, it, File(dir, it.fileName)) }
      staging.listFiles()?.forEach { staged ->
        val target = File(dir, staged.name)
        if (!staged.renameTo(target)) throw java.io.IOException("Sticker nicht übernommen: ${staged.name}")
      }
      staging.deleteRecursively()
      val entries = contents.manifest.stickers.mapIndexed { i, s ->
        val f = File(dir, s.fileName)
        StickerEntry(s.fileName, s.emojis.ifEmpty { listOf("😂") }, false, f.length(), now + i)
      }
      val keep = names + "tray.png"
      dir.listFiles()?.forEach { if (it.name !in keep) it.delete() }
      PackTrash.dropReturned(context, id, names)
      val record = PackRecord(
        identifier = id,
        name = name,
        publisher = old?.publisher ?: "Instant Sticker",
        trayImageFile = "tray.png",
        animated = contents.manifest.animated,
        imageDataVersion = (old?.imageDataVersion ?: 0L) + 1L,
        addedToWhatsApp = old?.addedToWhatsApp ?: false,
        stickers = entries.toMutableList(),
      )
      StickerPackStore.ensurePackIntegrity(context, record)
      val idx = packs.indexOfFirst { it.identifier == id }
      if (idx >= 0) packs[idx] = record else packs.add(record)
      StickerPackStore.savePacks(context, packs)
      StickerPackStore.notifyProviderChanged(context, id)
    }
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
