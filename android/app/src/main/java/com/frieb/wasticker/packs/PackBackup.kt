package com.frieb.wasticker.packs

import com.frieb.wasticker.bridge.optString
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.io.OutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

/**
 * "Alle Packs sichern": one ZIP that holds every pack as its own pack file
 * ([PackArchive]) plus a small index. Pure JVM so it can be unit tested; reading
 * validates everything because the file comes from outside (Drive, download …).
 * A single ".stickerpack.zip" is accepted too, so "Wiederherstellen" also imports one pack.
 */
object PackBackup {
  const val INDEX = "instant-sticker-backup.json"

  /** Format 2 adds [SETTINGS]; format 1 files (packs only) are still read. */
  const val FORMAT_VERSION = 2
  const val SETTINGS = "settings.json"
  const val MAX_PACKS = 200

  /** One pack file: 30 stickers of up to 1 MB plus tray and manifest. */
  private const val MAX_PACK_BYTES = (PackArchive.MAX_STICKERS + 2) * PackArchive.MAX_FILE_BYTES
  private const val MAX_INDEX_BYTES = 64_000

  class InvalidBackupException(message: String) : IllegalArgumentException(message)

  /** Writes the backup; [packs] are (name, pack file bytes) in display order, [settings] from [BackupSettings]. */
  fun write(out: OutputStream, packs: List<Pair<String, ByteArray>>, settings: String? = null) {
    require(packs.isNotEmpty()) { "Es gibt noch keine Packs mit Stickern." }
    val names = packs.indices.map { "pack_${(it + 1).toString().padStart(3, '0')}.stickerpack.zip" }
    ZipOutputStream(out).use { zip ->
      zip.putNextEntry(ZipEntry(INDEX))
      val index = JSONObject().apply {
        put("format", FORMAT_VERSION)
        put(
          "packs",
          JSONArray().apply {
            packs.forEachIndexed { i, (name, _) ->
              put(
                JSONObject().apply {
                  put("file", names[i])
                  put("name", name)
                }
              )
            }
          }
        )
      }
      zip.write(index.toString().toByteArray(Charsets.UTF_8))
      zip.closeEntry()
      if (settings != null) {
        zip.putNextEntry(ZipEntry(SETTINGS))
        zip.write(settings.toByteArray(Charsets.UTF_8))
        zip.closeEntry()
      }
      packs.forEachIndexed { i, (_, bytes) ->
        zip.putNextEntry(ZipEntry(names[i]))
        zip.write(bytes)
        zip.closeEntry()
      }
    }
  }

  /**
   * Reads a backup (or a single pack file) and returns every valid pack, in order.
   * Packs that fail validation are skipped and counted in [Result.skipped].
   */
  fun read(input: InputStream): Result {
    val raw = LinkedHashMap<String, ByteArray>()
    var indexText: String? = null
    var packManifest: ByteArray? = null
    var settingsText: String? = null
    ZipInputStream(input).use { zip ->
      var entry = zip.nextEntry
      var count = 0
      while (entry != null) {
        if (++count >
          MAX_PACKS + PackArchive.MAX_STICKERS + 10
        ) {
          throw InvalidBackupException("Sicherung enthält zu viele Dateien.")
        }
        if (!entry.isDirectory) {
          when (entry.name) {
            INDEX -> indexText = String(readLimited(zip, MAX_INDEX_BYTES), Charsets.UTF_8)
            PackArchive.MANIFEST -> packManifest = readLimited(zip, MAX_INDEX_BYTES)
            SETTINGS -> settingsText = String(readLimited(zip, MAX_INDEX_BYTES), Charsets.UTF_8)
            else -> raw[entry.name] = readLimited(zip, MAX_PACK_BYTES)
          }
        }
        entry = zip.nextEntry
      }
    }
    if (indexText == null && packManifest != null) {
      // A single pack file: rebuild it and read it with the normal pack rules.
      return Result(listOf(PackArchive.read(ByteArrayInputStream(rezip(packManifest!!, raw)))), 0, null)
    }
    val files = parseIndex(indexText ?: throw InvalidBackupException("Das ist keine Instant-Sticker-Sicherung."))
    val packs = ArrayList<PackArchive.Contents>()
    var skipped = 0
    for (file in files) {
      val bytes = raw[file]
      if (bytes == null) {
        skipped++
        continue
      }
      try {
        packs += PackArchive.read(ByteArrayInputStream(bytes))
      } catch (_: PackArchive.InvalidPackException) {
        skipped++
      }
    }
    if (packs.isEmpty()) throw InvalidBackupException("In der Sicherung ist kein lesbares Pack.")
    return Result(packs, skipped, settingsText)
  }

  /** [settings] is the raw settings JSON of a format 2 backup (parse with [BackupSettings.parse]), else null. */
  class Result(val packs: List<PackArchive.Contents>, val skipped: Int, val settings: String?)

  /** File names listed in the index, in order; only safe pack file names. */
  fun parseIndex(json: String): List<String> {
    val root = try {
      JSONObject(json)
    } catch (
      _: Exception
    ) {
      throw InvalidBackupException("Sicherung ist beschädigt.")
    }
    if (root.optInt("format", 0) !in
      1..FORMAT_VERSION
    ) {
      throw InvalidBackupException("Diese Sicherung ist zu neu für deine App-Version.")
    }
    val arr = root.optJSONArray("packs") ?: throw InvalidBackupException("Sicherung enthält keine Packs.")
    return (0 until minOf(arr.length(), MAX_PACKS))
      .mapNotNull { arr.optJSONObject(it)?.optString("file", "") }
      .filter { PackArchive.isSafeName(it, "zip") }
  }

  private fun rezip(manifest: ByteArray, files: Map<String, ByteArray>): ByteArray {
    val out = ByteArrayOutputStream()
    ZipOutputStream(out).use { zip ->
      zip.putNextEntry(ZipEntry(PackArchive.MANIFEST))
      zip.write(manifest)
      zip.closeEntry()
      files.forEach { (name, bytes) ->
        zip.putNextEntry(ZipEntry(name))
        zip.write(bytes)
        zip.closeEntry()
      }
    }
    return out.toByteArray()
  }

  private fun readLimited(input: InputStream, limit: Int): ByteArray {
    val out = ByteArrayOutputStream()
    val buf = ByteArray(16 * 1024)
    while (true) {
      val n = input.read(buf)
      if (n < 0) break
      if (out.size() + n > limit) throw InvalidBackupException("Sicherung ist zu groß.")
      out.write(buf, 0, n)
    }
    return out.toByteArray()
  }
}
