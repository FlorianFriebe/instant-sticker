package com.frieb.wasticker.packs

import android.content.Context
import com.frieb.wasticker.bridge.StickerProjectStore
import com.frieb.wasticker.packs.StickerPackStore.PackRecord
import com.frieb.wasticker.packs.StickerPackStore.StickerEntry
import java.io.File
import java.io.IOException

/**
 * "Mülleimer": deleted packs and stickers wait here 30 days ([TrashEntry.KEEP_DAYS]) before they
 * are gone for good. Each item is a folder with entry.json plus its files (a pack also keeps
 * its index record). With the Drive sync a deletion reaches the other devices as a deletion
 * there, so every device has it in its own trash; restoring syncs back everywhere.
 */
object PackTrash {
  private const val DIR = "pack_trash"
  private const val META = "entry.json"
  private const val RECORD = "record.json"
  private const val PENDING = ".pending-index"

  private fun root(context: Context) = File(context.filesDir, DIR).apply { mkdirs() }

  private fun newFolder(context: Context, base: String): File {
    var f = File(root(context), "${base}_${System.currentTimeMillis()}")
    var n = 2
    while (f.exists()) f = File(root(context), "${base}_${System.currentTimeMillis()}_${n++}")
    return f.apply { mkdirs() }
  }

  /** Copies a pack before changing the index. Caller holds the store lock. */
  internal fun stagePack(context: Context, pack: PackRecord, packDir: File): File? {
    val real = pack.stickers.count { !it.isPlaceholder }
    if (real == 0) return null
    return stage(context, "pack") { folder ->
      packDir.copyRecursively(folder)
      File(folder, RECORD).writeText(PackIndexJson.serialize(listOf(pack)))
      TrashEntry(
        folder.name,
        TrashEntry.Kind.PACK,
        pack.identifier,
        pack.name,
        pack.animated,
        System.currentTimeMillis(),
        stickerCount = real
      )
    }
  }

  /** Copies a sticker before changing the index. Caller holds the store lock. */
  internal fun stageSticker(context: Context, pack: PackRecord, entry: StickerEntry, file: File): File? {
    if (entry.isPlaceholder || !file.exists()) return null
    return stage(context, "sticker") { folder ->
      file.copyTo(File(folder, entry.fileName))
      val sound = copyStickerSound(file.parentFile!!, entry.soundFile, folder, entry.fileName)
      TrashEntry(
        folder.name,
        TrashEntry.Kind.STICKER,
        pack.identifier,
        pack.name,
        pack.animated,
        System.currentTimeMillis(),
        entry.fileName,
        entry.emojis,
        soundFile = sound,
        text = entry.text,
      )
    }
  }

  private fun stage(context: Context, kind: String, copy: (File) -> TrashEntry): File {
    val folder = newFolder(context, kind)
    try {
      File(folder, PENDING).createNewFile()
      val entry = copy(folder)
      File(folder, META).writeText(entry.toJson())
      return folder
    } catch (error: Exception) {
      folder.deleteRecursively()
      throw error
    }
  }

  /** Discards staged copies if the index still references the originals. */
  internal fun commitDeletion(staged: File?, saveIndex: () -> Unit) {
    try {
      saveIndex()
    } catch (error: Exception) {
      staged?.deleteRecursively()
      throw error
    }
    staged?.let { File(it, PENDING).delete() }
  }

  /** Everything in the trash, newest first; deletes what is older than 30 days. */
  fun list(context: Context): List<TrashEntry> = synchronized(StickerPackStore) {
    val now = System.currentTimeMillis()
    val active by lazy { StickerPackStore.loadPacks(context).associateBy { it.identifier } }
    root(context).listFiles().orEmpty().mapNotNull { folder ->
      val pending = File(folder, PENDING).exists()
      val e = try {
        File(folder, META).takeIf { it.exists() }?.let { TrashEntry.parse(it.readText()) }
      } catch (_: IOException) {
        // Keep inaccessible entries for a later attempt.
        return@mapNotNull null
      }
      if (e == null) {
        // Keep the copied media if a trash record is missing or damaged.
        null
      } else if (e.expired(now)) {
        folder.deleteRecursively()
        null
      } else if (pending) {
        val pack = active[e.packId]
        val originalIndexed = pack != null &&
          (e.kind == TrashEntry.Kind.PACK || pack.stickers.any { it.fileName == e.fileName })
        if (originalIndexed) null else e
      } else {
        e
      }
    }.sortedByDescending { it.deletedAt }
  }

  private fun entries(context: Context): List<TrashEntry> = root(context).listFiles().orEmpty().mapNotNull { folder ->
    runCatching { TrashEntry.parse(File(folder, META).readText()) }.getOrNull()
  }

  /** Whole packs waiting here: those the person deleted. */
  internal fun packIds(context: Context): Set<String> =
    entries(context).filter { it.kind == TrashEntry.Kind.PACK }.map { it.packId }.toSet()

  internal fun packNames(context: Context): Set<String> =
    entries(context).filter { it.kind == TrashEntry.Kind.PACK }.map { it.packName }.toSet()

  /** Every sticker file waiting here. Reads folders only, so it needs no lock. */
  internal fun stickerFiles(context: Context): List<File> =
    root(context).listFiles().orEmpty().flatMap { folder ->
      folder.listFiles().orEmpty().filter { it.isFile && it.extension == "webp" }
    }

  /** "Bearbeiten" comes back with a sticker that got a new place ([to]) when it was restored. */
  private fun bringProject(context: Context, from: Pair<String, String>, to: Pair<String, String>) {
    if (from == to) return
    // Without its project the sticker still opens as a picture; that must not stop the restore.
    runCatching { StickerProjectStore.copyForSticker(context, from.first, from.second, to.first, to.second) }
  }

  /** The stickers of [names] (in order) were imported as the new pack [packId]. */
  private fun bringProjects(context: Context, fromPack: String, names: List<String>, packId: String): String {
    val now = StickerPackStore.getPackById(context, packId)?.stickers.orEmpty().filter { !it.isPlaceholder }
    names.zip(now).forEach { (old, entry) -> bringProject(context, fromPack to old, packId to entry.fileName) }
    return packId
  }

  /** Picture for the list: the pack's tray icon or the sticker itself. */
  fun preview(context: Context, e: TrashEntry): File? {
    val folder = File(root(context), e.id)
    val f = if (e.kind == TrashEntry.Kind.STICKER) File(folder, e.fileName ?: return null) else File(folder, "tray.png")
    return f.takeIf { it.exists() }
  }

  fun delete(context: Context, id: String) = synchronized(StickerPackStore) {
    File(root(context), id).takeIf { it.parentFile == root(context) }?.deleteRecursively()
    Unit
  }

  fun empty(context: Context) = synchronized(StickerPackStore) {
    root(context).listFiles()?.forEach { it.deleteRecursively() }
  }

  /** The Drive sync brought [packId] (with these files) back: drop the trash copies of it. */
  internal fun dropReturned(context: Context, packId: String, fileNames: Set<String>) {
    list(context).forEach { e ->
      val back = e.packId == packId && (e.kind == TrashEntry.Kind.PACK || e.fileName in fileNames)
      if (back) delete(context, e.id)
    }
  }

  /** Puts the item back; returns the pack it is in now. */
  fun restore(context: Context, id: String): String = synchronized(StickerPackStore) {
    val folder = File(root(context), id)
    val e = File(folder, META).takeIf { it.exists() }?.let { TrashEntry.parse(it.readText()) }
      ?: throw IllegalArgumentException("Nicht mehr im Mülleimer.")
    val packId = if (e.kind ==
      TrashEntry.Kind.PACK
    ) {
      restorePack(context, e, folder)
    } else {
      restoreSticker(context, e, folder)
    }
    folder.deleteRecursively()
    packId
  }

  private fun restorePack(context: Context, e: TrashEntry, folder: File): String {
    val packs = StickerPackStore.loadPacks(context)
    val record = PackIndexJson.parse(File(folder, RECORD).readText()).first()
    if (packs.none { it.identifier == record.identifier }) {
      val dir = StickerPackStore.packDir(context, record.identifier)
      folder.listFiles()?.filter {
        it.name != META && it.name != RECORD && it.name != PENDING
      }?.forEach { it.copyTo(File(dir, it.name), true) }
      record.imageDataVersion += 1L
      StickerPackStore.ensurePackIntegrity(context, record)
      packs.add(record)
      StickerPackStore.savePacks(context, packs)
      DeletedPacks.remove(context, record.identifier)
      StickerPackStore.notifyProviderChanged(context, record.identifier)
      return record.identifier
    }
    // Same pack exists again (synced back meanwhile): restore as a new pack.
    val manifest = PackArchive.Manifest(
      e.packName,
      e.animated,
      record.stickers.filter { !it.isPlaceholder }
        .map { PackArchive.Entry(it.fileName, it.emojis, it.soundFile, it.text) },
      "tray.png".takeIf { File(folder, it).exists() },
    )
    val newId = StickerPackStore.importPack(context, manifest, folder)
    return bringProjects(context, record.identifier, manifest.stickers.map { it.fileName }, newId)
  }

  private fun restoreSticker(context: Context, e: TrashEntry, folder: File): String {
    val src = File(folder, e.fileName ?: throw IllegalArgumentException("Sticker fehlt."))
    val packs = StickerPackStore.loadPacks(context)
    val pack = packs.firstOrNull { it.identifier == e.packId && it.animated == e.animated }
    if (pack != null && pack.stickers.count { !it.isPlaceholder } < StickerPackStore.MAX_STICKERS) {
      val dir = StickerPackStore.packDir(context, pack.identifier)
      var name = e.fileName
      var n = 2
      while (File(dir, name).exists()) name = "${n++}_${e.fileName}"
      src.copyTo(File(dir, name), true)
      pack.stickers.firstOrNull { it.isPlaceholder }?.let { ph ->
        pack.stickers.remove(ph)
        File(dir, ph.fileName).delete()
      }
      val at = pack.stickers.indexOfFirst { it.isPlaceholder }.let { if (it < 0) pack.stickers.size else it }
      pack.stickers.add(
        at,
        StickerEntry(
          name,
          e.emojis.ifEmpty {
            listOf("😂")
          },
          false,
          File(dir, name).length(),
          System.currentTimeMillis(),
          soundFile = copyStickerSound(folder, e.soundFile, dir, name),
          text = e.text,
        )
      )
      pack.imageDataVersion += 1L
      StickerPackStore.ensurePackIntegrity(context, pack)
      StickerPackStore.savePacks(context, packs)
      bringProject(context, e.packId to e.fileName, pack.identifier to name)
      StickerPackStore.notifyProviderChanged(context, pack.identifier)
      return pack.identifier
    }
    // Pack gone or full: the sticker comes back in a pack of its own.
    val manifest = PackArchive.Manifest(
      e.packName,
      e.animated,
      listOf(PackArchive.Entry(e.fileName, e.emojis, e.soundFile, e.text)),
      null
    )
    val newId = StickerPackStore.importPack(context, manifest, folder)
    return bringProjects(context, e.packId, listOf(e.fileName), newId)
  }
}
