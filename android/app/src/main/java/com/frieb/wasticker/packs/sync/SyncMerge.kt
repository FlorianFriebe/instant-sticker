package com.frieb.wasticker.packs.sync

import com.frieb.wasticker.packs.PackArchive
import java.security.MessageDigest

/**
 * Google-Drive-Sync: the same pack was changed on two devices. All stickers of both versions go
 * into one pack (this device's first, in its order, then the new ones from Drive; equal pictures
 * only once). What does not fit into one pack (30) comes back as [Result.overflow] for a second
 * pack, so no sticker is lost. Pure, unit tested.
 */
object SyncMerge {
  class Result(val merged: PackArchive.Contents, val overflow: PackArchive.Contents?)

  fun merge(local: PackArchive.Contents, remote: PackArchive.Contents, max: Int = PackArchive.MAX_STICKERS): Result {
    val seen = HashSet<String>()
    val names = HashSet<String>()
    val entries = ArrayList<PackArchive.Entry>()
    val files = HashMap<String, ByteArray>()

    fun add(source: PackArchive.Contents) {
      source.manifest.stickers.forEach { s ->
        val bytes = source.files[s.fileName] ?: return@forEach
        val sound = s.soundFile?.let(source.files::get)
        if (!seen.add(hash(bytes) + (sound?.let(::hash) ?: ""))) return@forEach
        var name = s.fileName
        var n = 2
        while (name in names) name = "${n++}_${s.fileName}"
        names += name
        val soundName = sound?.let {
          val original = requireNotNull(s.soundFile)
          var candidate = original
          var suffix = 2
          while (candidate in names) {
            candidate = "sound_${suffix++}_${original.takeLast(112)}"
          }
          names += candidate
          files[candidate] = it
          candidate
        }
        entries += PackArchive.Entry(name, s.emojis, soundName, s.text)
        files[name] = bytes
      }
    }
    add(local)
    add(remote)

    val tray = local.manifest.tray?.let { t -> local.files[t]?.let { t to it } }
    fun contents(part: List<PackArchive.Entry>, withTray: Boolean): PackArchive.Contents {
      val f = part.flatMap { listOfNotNull(it.fileName, it.soundFile) }
        .associateWith { files.getValue(it) }.toMutableMap()
      val trayName = if (withTray && tray != null && tray.first !in f) tray.first.also { f[it] = tray.second } else null
      return PackArchive.Contents(local.manifest.copy(stickers = part, tray = trayName), f)
    }
    val first = entries.take(max)
    val rest = entries.drop(max)
    return Result(contents(first, true), if (rest.isEmpty()) null else contents(rest.take(max), false))
  }

  private fun hash(b: ByteArray): String = MessageDigest.getInstance("SHA-256").digest(b).joinToString("") {
    "%02x".format(it)
  }
}
