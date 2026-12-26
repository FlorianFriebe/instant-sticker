package com.frieb.wasticker.packs

import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.InputStream
import java.io.OutputStream
import java.security.DigestInputStream
import java.security.MessageDigest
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

  /**
   * Last entry: SHA-256 of every other entry. Its presence also proves the file was written to
   * the end. Older backups have none and are read as before; older apps ignore it.
   */
  const val CHECKSUMS = "checksums.json"
  const val MAX_PACKS = 200
  private const val PROJECT_FORMAT = 3
  private const val PROJECTS = "projects/"
  private const val PROJECT_COMPONENT = "[A-Za-z0-9_-][A-Za-z0-9._-]{0,119}"
  private val projectEntry =
    Regex("projects/(pack_[0-9]{3}\\.stickerpack\\.zip)/($PROJECT_COMPONENT\\.webp)/($PROJECT_COMPONENT)")
  internal const val MAX_PROJECT_BYTES = 84L * 1024L * 1024L
  internal const val PROJECT_JSON = "project.json"
  internal const val MAX_PROJECT_JSON_BYTES = 4L * 1024L * 1024L

  /** One pack file: 30 stickers of up to 1 MB plus tray and manifest. */
  private const val MAX_PACK_BYTES = (PackArchive.MAX_STICKERS + 2) * PackArchive.MAX_FILE_BYTES +
    PackArchive.MAX_STICKERS * StickerSoundRules.MAX_BYTES
  private const val MAX_INDEX_BYTES = 64_000
  private const val MAX_CHECKSUM_BYTES = 4_000_000

  class InvalidBackupException(message: String) : IllegalArgumentException(message)

  /** Writes the backup; [packs] are (name, pack file bytes) in display order, [settings] from [BackupSettings]. */
  fun write(out: OutputStream, packs: List<Pair<String, ByteArray>>, settings: String? = null) =
    write(out, packs, settings, null)

  internal fun write(
    out: OutputStream,
    packs: List<Pair<String, ByteArray>>,
    settings: String?,
    writeProjects: ((Int, (String, File) -> Unit) -> Unit)?,
  ) {
    require(packs.isNotEmpty()) { "Es gibt noch keine Packs mit Stickern." }
    require(packs.size <= MAX_PACKS) { "Die Sicherung darf höchstens $MAX_PACKS Packs enthalten." }
    val names = packs.indices.map { "pack_${(it + 1).toString().padStart(3, '0')}.stickerpack.zip" }
    val sums = JSONObject()
    ZipOutputStream(out).use { zip ->
      fun put(name: String, bytes: ByteArray) {
        zip.putNextEntry(ZipEntry(name))
        zip.write(bytes)
        zip.closeEntry()
        sums.put(name, sha256(bytes))
      }

      val index = JSONObject().apply {
        put("format", if (writeProjects == null) FORMAT_VERSION else PROJECT_FORMAT)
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
      put(INDEX, index.toString().toByteArray(Charsets.UTF_8))
      if (settings != null) put(SETTINGS, settings.toByteArray(Charsets.UTF_8))
      packs.forEachIndexed { i, (_, bytes) ->
        put(names[i], bytes)
        writeProjects?.invoke(i) { relativePath, source ->
          val path = "$PROJECTS${names[i]}/$relativePath"
          require(projectEntry.matches(path))
          zip.putNextEntry(ZipEntry(path))
          val digest = MessageDigest.getInstance("SHA-256")
          DigestInputStream(source.inputStream(), digest).use { it.copyTo(zip) }
          zip.closeEntry()
          sums.put(path, hex(digest.digest()))
        }
      }
      zip.putNextEntry(ZipEntry(CHECKSUMS))
      zip.write(JSONObject().put("sha256", sums).toString().toByteArray(Charsets.UTF_8))
      zip.closeEntry()
    }
  }

  /**
   * Reads a backup (or a single pack file) and returns every valid pack, in order.
   * Packs that fail validation are skipped and counted in [Result.skipped].
   */
  fun read(input: InputStream, projectDir: File? = null): Result {
    val raw = LinkedHashMap<String, ByteArray>()
    var indexText: String? = null
    var packManifest: ByteArray? = null
    var settingsText: String? = null
    val projects = mutableMapOf<String, MutableMap<String, File>>()
    val projectSizes = mutableMapOf<File, Long>()
    val seen = HashSet<String>()
    val sums = HashMap<String, String>()
    var checksums: String? = null
    ZipInputStream(input).use { zip ->
      var entry = zip.nextEntry
      var count = 0
      while (entry != null) {
        if (!entry.name.startsWith(PROJECTS) && ++count > MAX_PACKS + PackArchive.MAX_STICKERS * 2 + 10) {
          throw InvalidBackupException("Sicherung enthält zu viele Dateien.")
        }
        if (!entry.isDirectory) {
          if (!seen.add(entry.name)) throw InvalidBackupException("Die Sicherung enthält doppelte Dateien.")
          val digest = MessageDigest.getInstance("SHA-256")
          val data = DigestInputStream(zip, digest)
          when (entry.name) {
            INDEX -> indexText = String(readLimited(data, MAX_INDEX_BYTES), Charsets.UTF_8)
            PackArchive.MANIFEST -> packManifest = readLimited(data, MAX_INDEX_BYTES)
            SETTINGS -> settingsText = String(readLimited(data, MAX_INDEX_BYTES), Charsets.UTF_8)
            CHECKSUMS -> checksums = String(readLimited(data, MAX_CHECKSUM_BYTES), Charsets.UTF_8)
            else -> {
              if (!entry.name.startsWith(PROJECTS)) {
                raw[entry.name] = readLimited(data, MAX_PACK_BYTES)
              } else {
                val match = projectEntry.matchEntire(entry.name)
                  ?: throw InvalidBackupException("Ungültige Projektdatei in der Sicherung.")
                val (pack, sticker, name) = match.destructured
                val staging = projectDir ?: throw InvalidBackupException("Kein Speicherort für Projekte.")
                val folder = File(File(staging, pack), sticker)
                val limit = MAX_PROJECT_BYTES - (projectSizes[folder] ?: 0L)
                val file = File(folder, name)
                if (file.exists() || (!folder.isDirectory && !folder.mkdirs())) {
                  throw InvalidBackupException("Projektdatei konnte nicht vorbereitet werden.")
                }
                projects.getOrPut(pack) { mutableMapOf() }[sticker] = folder
                val fileLimit = if (name == PROJECT_JSON) minOf(limit, MAX_PROJECT_JSON_BYTES) else limit
                val bytes = file.outputStream().use { copyLimited(data, it, fileLimit) }
                projectSizes[folder] = MAX_PROJECT_BYTES - limit + bytes
              }
            }
          }
          sums[entry.name] = hex(digest.digest())
        }
        entry = zip.nextEntry
      }
    }
    if (indexText == null && packManifest != null) {
      if (projects.isNotEmpty()) throw InvalidBackupException("Projekte brauchen eine vollständige Sicherung.")
      // A single pack file: rebuild it and read it with the normal pack rules.
      return Result(listOf(PackArchive.read(ByteArrayInputStream(rezip(packManifest!!, raw)))), 0, null)
    }
    val index = indexText ?: throw InvalidBackupException("Das ist keine Sicherung von Instant Sticker.")
    val damaged = checksums?.let { damagedEntries(it, sums) }.orEmpty()
    if (INDEX in damaged || SETTINGS in damaged) throw InvalidBackupException("Sicherung ist beschädigt.")
    // A damaged pack file is skipped below; a damaged project leaves its sticker without one.
    damaged.filter { it.startsWith(PROJECTS) }.forEach { path ->
      projectEntry.matchEntire(path)?.destructured?.let { (pack, sticker) ->
        projects[pack]?.remove(sticker)?.deleteRecursively()
      }
    }
    damaged.filter { !it.startsWith(PROJECTS) }.forEach { raw.remove(it) }
    val files = parseIndex(index).distinct()
    if (projects.keys.any {
        it !in files
      }
    ) {
      throw InvalidBackupException("Ein Projekt gehört zu keinem gesicherten Pack.")
    }
    val packs = ArrayList<PackArchive.Contents>()
    val includedProjects = mutableMapOf<PackArchive.Contents, Map<String, File>>()
    var skipped = 0
    for (file in files) {
      val bytes = raw[file]
      if (bytes == null) {
        skipped++
        continue
      }
      try {
        val pack = PackArchive.read(ByteArrayInputStream(bytes))
        packs += pack
        val stickers = pack.manifest.stickers.map { it.fileName }.toSet()
        projects[file]?.let { staged ->
          if (staged.any { (name, dir) -> name !in stickers || !File(dir, PROJECT_JSON).isFile }) {
            throw InvalidBackupException("Ein Sticker-Projekt in der Sicherung ist unvollständig.")
          }
          includedProjects[pack] = staged
        }
      } catch (_: PackArchive.InvalidPackException) {
        skipped++
      }
    }
    if (packs.isEmpty()) throw InvalidBackupException("In der Sicherung ist kein lesbares Pack.")
    return Result(packs, skipped, settingsText, includedProjects)
  }

  /**
   * Entries whose bytes differ from [CHECKSUMS], or are listed there but missing (cut-off file).
   * A broken checksum list itself makes the whole backup suspect.
   */
  private fun damagedEntries(json: String, actual: Map<String, String>): Set<String> {
    val expected = try {
      JSONObject(json).getJSONObject("sha256")
    } catch (_: Exception) {
      throw InvalidBackupException("Sicherung ist beschädigt.")
    }
    return expected.keys().asSequence().filter { actual[it] != expected.optString(it) }.toSet()
  }

  private fun sha256(bytes: ByteArray) = hex(MessageDigest.getInstance("SHA-256").digest(bytes))

  private fun hex(bytes: ByteArray) = bytes.joinToString("") { "%02x".format(it) }

  /** [settings] is the raw settings JSON of a format 2 backup (parse with [BackupSettings.parse]), else null. */
  class Result(
    val packs: List<PackArchive.Contents>,
    val skipped: Int,
    val settings: String?,
    internal val projects: Map<PackArchive.Contents, Map<String, File>> = emptyMap(),
  )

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
      1..PROJECT_FORMAT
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
    copyLimited(input, out, limit.toLong())
    return out.toByteArray()
  }

  private fun copyLimited(input: InputStream, out: OutputStream, limit: Long): Long {
    val buf = ByteArray(16 * 1024)
    var bytes = 0L
    while (true) {
      val n = input.read(buf)
      if (n < 0) break
      bytes += n
      if (bytes > limit) throw InvalidBackupException("Sicherung ist zu groß.")
      out.write(buf, 0, n)
    }
    return bytes
  }
}
