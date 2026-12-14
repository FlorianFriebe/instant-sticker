package com.frieb.wasticker.packs.sync

import android.content.Context
import com.frieb.wasticker.packs.PackArchive
import com.frieb.wasticker.packs.StickerPackStore
import java.io.ByteArrayInputStream
import java.io.File

/**
 * Google-Drive-Sync: one sync run. Reads the Drive index and this device's last state, lets
 * [SyncPlan] decide per pack, then uploads, downloads, merges ([SyncMerge]) and deletes, and writes both indexes.
 * Blocking; only one run at a time.
 */
object PackSync {
  private const val INDEX = "index.json"
  private const val ZIP_MIME = "application/zip"

  class Summary(val uploaded: Int, val downloaded: Int, val deleted: Int, val copies: Int, val merged: Int)

  private fun baseFile(context: Context) = File(context.filesDir, "drive_sync.json")

  fun base(context: Context): SyncIndex.Base =
    SyncIndex.parseBase(baseFile(context).takeIf { it.exists() }?.readText())

  /** Forgets the synced state (switch turned off), so the next start compares from scratch. */
  fun reset(context: Context) {
    baseFile(context).delete()
  }

  private fun zipName(id: String) = "pack-$id.zip"

  @Synchronized
  fun run(context: Context, drive: DriveRest, account: String?): Summary {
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
    val local = packs.mapValues { SyncedPacks.fingerprint(context, it.value) }

    val newRemote = LinkedHashMap(remote.packs)
    val newBase = HashMap(base)
    var up = 0
    var down = 0
    var del = 0
    var copies = 0
    var merged = 0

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

    for (action in SyncPlan.plan(local, remote.remote(), base)) {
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
    return Summary(up, down, del, copies, merged)
  }
}
