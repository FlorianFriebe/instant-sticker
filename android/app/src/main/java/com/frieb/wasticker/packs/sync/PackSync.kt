package com.frieb.wasticker.packs.sync

import android.content.Context
import com.frieb.wasticker.bridge.StickerProjectStore
import com.frieb.wasticker.packs.DeletedPacks
import com.frieb.wasticker.packs.PackArchive
import com.frieb.wasticker.packs.PackTrash
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.system.CrashLog
import java.io.ByteArrayInputStream
import java.io.File
import java.net.SocketException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import javax.net.ssl.SSLException

/**
 * Google-Drive-Sync: one sync run. Reads the Drive index and this device's last state, lets
 * [SyncPlan] decide per pack, then uploads, downloads, merges ([SyncMerge]) and deletes, and writes both indexes.
 * Blocking; only one run at a time.
 */
object PackSync {
  private const val INDEX = "index.json"
  private const val ZIP_MIME = "application/zip"

  class Summary(
    val uploaded: Int,
    val downloaded: Int,
    val deleted: Int,
    val copies: Int,
    val merged: Int,
    val projects: Int = 0,
    /** Packs skipped because something was wrong with them; the next run tries them again. */
    val failed: Int = 0,
  )

  private fun baseFile(context: Context) = File(context.filesDir, "drive_sync.json")

  fun base(context: Context): SyncIndex.Base =
    SyncIndex.parseBase(baseFile(context).takeIf { it.exists() }?.readText())

  /** Forgets the synced state (switch turned off), so the next start compares from scratch. */
  fun reset(context: Context) {
    baseFile(context).delete()
  }

  private fun zipName(id: String) = "pack-$id.zip"

  @Synchronized
  fun run(context: Context, drive: DriveFiles, account: String?): Summary {
    val files = drive.list()
    val indexId = files[INDEX]
    val remote = SyncIndex.parseDrive(indexId?.let { String(drive.download(it), Charsets.UTF_8) })
    val oldBase = base(context)
    // Another Google account than last time: nothing in common, compare from scratch.
    val base = if (oldBase.account != null &&
      account != null &&
      oldBase.account != account
    ) {
      emptyMap()
    } else {
      oldBase.packs
    }
    val packs = SyncedPacks.syncable(context).associateBy { it.identifier }
    // A pack still listed but without stickers was emptied by hand; one that is just missing was not deleted.
    val emptied = StickerPackStore.loadPacks(context).map { it.identifier }.toSet() - packs.keys
    val deletedHere = DeletedPacks.ids(context) + PackTrash.packIds(context) + emptied
    val local = packs.mapValues { SyncedPacks.fingerprint(context, it.value) }

    val newRemote = LinkedHashMap(remote.packs)
    val newBase = HashMap(base)
    var up = 0
    var down = 0
    var del = 0
    var copies = 0
    var merged = 0
    var failed = 0

    fun upload(id: String) {
      // Read again: a merge may just have changed the pack.
      val pack = StickerPackStore.getPackById(context, id) ?: return
      val fp = SyncedPacks.fingerprint(context, pack)
      val bytes = SyncedPacks.packFile(context, pack)
      val existing = remote.packs[id]?.fileId ?: files[zipName(id)]
      val fileId = if (existing != null) {
        drive.update(existing, bytes, ZIP_MIME)
        existing
      } else {
        drive.create(zipName(id), bytes, ZIP_MIME)
      }
      newRemote[id] = SyncIndex.Entry(fp, fileId, pack.name)
      newBase[id] = fp
      up++
    }

    fun fetch(id: String): PackArchive.Contents? {
      val fileId = remote.packs[id]?.fileId ?: files[zipName(id)] ?: return null
      return PackArchive.read(ByteArrayInputStream(drive.download(fileId)))
    }

    fun apply(action: SyncPlan.Action) {
      val id = action.id
      when (action) {
        is SyncPlan.Action.Upload -> upload(id)
        is SyncPlan.Action.Download -> fetch(id)?.let {
          SyncedPacks.put(context, id, it)
          newBase[id] = remote.packs.getValue(id).fingerprint!!
          down++
        }
        is SyncPlan.Action.Merge -> {
          fetch(id)?.let { theirs ->
            val mine = PackArchive.read(ByteArrayInputStream(SyncedPacks.packFile(context, packs.getValue(id))))
            val result = SyncMerge.merge(mine, theirs)
            SyncedPacks.put(context, id, result.merged)
            result.overflow?.let {
              SyncedPacks.put(
                context,
                SyncedPacks.copyId(context, it.manifest.animated),
                it,
                "${it.manifest.name.take(29)} 2"
              )
              copies++
            }
            merged++
          }
          upload(id)
        }
        is SyncPlan.Action.DeleteLocal -> {
          StickerPackStore.deletePack(context, id)
          newBase.remove(id)
          del++
        }
        is SyncPlan.Action.DeleteRemote -> {
          remote.packs[id]?.fileId?.let { drive.delete(it) }
          newRemote[id] = SyncIndex.Entry(null, null, remote.packs[id]?.name.orEmpty())
          newBase.remove(id)
          del++
        }
        is SyncPlan.Action.Remember -> newBase[id] = action.fingerprint
        is SyncPlan.Action.Forget -> newBase.remove(id)
      }
    }

    for (action in SyncPlan.plan(local, remote.remote(), base, deletedHere)) {
      try {
        apply(action)
      } catch (e: Exception) {
        if (stopsEverything(e)) throw e
        // Its remembered state stays as it was, so the next run decides the same again.
        failed++
        CrashLog.record(context, "sync", "Pack übersprungen (${action.id})", e.stackTraceToString(), markUnseen = false)
      }
    }

    // Projects follow the packs; a failure here never undoes the pack sync above.
    val projects = try {
      syncProjects(context, drive, files, complete = failed == 0)
    } catch (e: DriveRest.AuthExpired) {
      throw e
    } catch (_: Exception) {
      0
    }

    val indexBytes = SyncIndex.serializeDrive(SyncIndex.Drive(newRemote)).toByteArray(Charsets.UTF_8)
    if (newRemote != remote.packs || indexId == null) {
      if (indexId !=
        null
      ) {
        drive.update(indexId, indexBytes, "application/json")
      } else {
        drive.create(INDEX, indexBytes, "application/json")
      }
    }
    // Written beside and renamed: a cut-off write must not leave a damaged state, which would
    // compare every pack from scratch on the next run.
    val target = baseFile(context)
    val staged = File(target.parentFile, target.name + ".new")
    staged.writeText(SyncIndex.serializeBase(SyncIndex.Base(account, newBase, System.currentTimeMillis())))
    if (!staged.renameTo(target)) {
      staged.delete()
      throw java.io.IOException("Sync-Stand nicht gespeichert.")
    }
    DeletedPacks.retain(context, newBase.keys)
    return Summary(up, down, del, copies, merged, projects, failed)
  }

  /** No connection or no permission: every other pack would fail the same way. */
  private fun stopsEverything(e: Exception): Boolean = e is DriveRest.AuthExpired ||
    e is SocketException ||
    e is SocketTimeoutException ||
    e is UnknownHostException ||
    e is SSLException

  /**
   * "Wieder bearbeiten" projects ([ProjectSync]): uploads the ones only this device has,
   * downloads the ones of stickers that came from another device, and removes Drive projects
   * whose sticker no longer exists anywhere. Returns how many projects were downloaded.
   */
  private fun syncProjects(context: Context, drive: DriveFiles, files: Map<String, String>, complete: Boolean): Int {
    val remote = files.mapNotNull { (name, id) -> ProjectSync.keyOf(name)?.let { it to id } }.toMap()
    // Key -> (pack, sticker file) of every local sticker, read after the packs were synced.
    val stickers = HashMap<String, Pair<String, String>>()
    for (pack in SyncedPacks.syncable(context)) {
      val dir = StickerPackStore.packDir(context, pack.identifier)
      for (s in pack.stickers.filter { !it.isPlaceholder }) {
        val file = File(dir, s.fileName).takeIf(File::isFile) ?: continue
        stickers.putIfAbsent(ProjectSync.key(file.readBytes()), pack.identifier to s.fileName)
      }
    }
    val local = stickers.mapValues { (_, at) -> StickerProjectStore.exists(context, at.first, at.second) }
    val plan = ProjectSync.plan(local, remote.keys, complete)
    for (key in plan.upload) {
      val (packId, fileName) = stickers.getValue(key)
      val parts = ArrayList<Pair<String, File>>()
      StickerProjectStore.backupFiles(context, packId, fileName) { name, file -> parts += name to file }
      val bytes = ProjectSync.zip(parts) ?: continue
      drive.create(ProjectSync.fileName(key), bytes, ZIP_MIME)
    }
    var downloaded = 0
    val staging = File(context.cacheDir, "drive_projects")
    for (key in plan.download) {
      val (packId, fileName) = stickers.getValue(key)
      val dir = File(staging, key)
      try {
        dir.deleteRecursively()
        ProjectSync.unzip(drive.download(remote.getValue(key)), dir)
        StickerProjectStore.prepareBackup(dir)
        StickerProjectStore.restoreBackup(context, packId, fileName, dir)
        downloaded++
      } catch (e: DriveRest.AuthExpired) {
        throw e
      } catch (_: Exception) {
        // A broken project only costs "Bearbeiten" for this sticker; the sticker itself is fine.
      } finally {
        dir.deleteRecursively()
      }
    }
    staging.deleteRecursively()
    if (plan.delete.isNotEmpty()) {
      // A sticker in the trash may come back, then "Bearbeiten" should, too.
      val inTrash = PackTrash.stickerFiles(context).map { ProjectSync.key(it.readBytes()) }.toSet()
      (plan.delete - inTrash).forEach { drive.delete(remote.getValue(it)) }
    }
    return downloaded
  }
}
