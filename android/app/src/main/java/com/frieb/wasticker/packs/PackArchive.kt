package com.frieb.wasticker.packs

import com.frieb.wasticker.bridge.optString
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.io.OutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

/**
 * "Pack-Datei": a ZIP with a manifest, sticker WebPs, optional sounds and the tray icon.
 * Pure JVM so it can be unit tested; reading validates everything because the file comes from outside.
 */
object PackArchive {
  const val MANIFEST = "instant-sticker-pack.json"
  const val FORMAT_VERSION = 1
  const val MAX_STICKERS = 30
  /** WhatsApp allows 100 KB static / 500 KB animated; leave room but stop zip bombs. */
  const val MAX_FILE_BYTES = 1_000_000
  private const val MAX_MANIFEST_BYTES = 64_000
  private const val MAX_NAME = 32

  data class Entry(
    val fileName: String,
    val emojis: List<String>,
    val soundFile: String? = null,
    /** The words on the sticker, for [StickerDescription]. */
    val text: String? = null,
  )

  data class Manifest(
    val name: String,
    val animated: Boolean,
    val stickers: List<Entry>,
    /** File name of the tray icon PNG inside the archive, or null. */
    val tray: String?
  )

  class Contents(val manifest: Manifest, val files: Map<String, ByteArray>)

  class InvalidPackException(message: String) : IllegalArgumentException(message)

  /** Plain file names only: no folders, no "..", expected extension. */
  fun isSafeName(name: String, ext: String): Boolean =
    name.isNotEmpty() &&
      name.length <= 100 &&
      name.endsWith(".$ext") &&
      name.none { it == '/' || it == '\\' || it.code < 32 } &&
      !name.startsWith(".")

  fun manifestJson(m: Manifest): String = JSONObject().apply {
    put("format", FORMAT_VERSION)
    put("name", m.name)
    put("animated", m.animated)
    if (m.tray != null) put("tray", m.tray)
    val stickers = JSONArray()
    m.stickers.forEach { s ->
      val sticker = JSONObject()
      sticker.put("file", s.fileName)
      s.soundFile?.let { sticker.put("soundFile", it) }
      sticker.put("emojis", JSONArray(s.emojis))
      s.text?.let { sticker.put("text", it) }
      stickers.put(sticker)
    }
    put("stickers", stickers)
  }.toString()

  fun parseManifest(json: String): Manifest {
    val root = try {
      JSONObject(json)
    } catch (e: Exception) {
      throw InvalidPackException("Pack-Datei ist beschädigt.")
    }
    if (root.optInt("format", 0) != FORMAT_VERSION) {
      throw InvalidPackException("Diese Pack-Datei ist zu neu für deine App-Version.")
    }
    val name = root.optString("name", "").trim().take(MAX_NAME).ifBlank { "Geteiltes Pack" }
    val arr = root.optJSONArray("stickers") ?: throw InvalidPackException("Pack-Datei enthält keine Sticker.")
    val stickers = (0 until minOf(arr.length(), MAX_STICKERS)).map { i ->
      val o = arr.optJSONObject(i) ?: throw InvalidPackException("Pack-Datei ist beschädigt.")
      val file = o.optString("file", "")
      if (!isSafeName(file, "webp")) throw InvalidPackException("Pack-Datei ist beschädigt.")
      val em = o.optJSONArray("emojis")
      val emojis = if (em == null) {
        emptyList()
      } else {
        (0 until minOf(em.length(), 3)).map { em.optString(it) }.filter { it.isNotBlank() }
      }
      val sound = o.optString("soundFile", "").takeIf { StickerSoundRules.isValidName(it) }
      Entry(file, emojis, sound, StickerDescription.textOf(listOf(o.optString("text", ""))))
    }
    if (stickers.isEmpty()) throw InvalidPackException("Pack-Datei enthält keine Sticker.")
    if (stickers.distinctBy { it.fileName }.size != stickers.size) {
      throw InvalidPackException("Pack-Datei enthält doppelte Sticker-Dateien.")
    }
    val tray = root.optString("tray", "").takeIf { isSafeName(it, "png") }
    return Manifest(name, root.optBoolean("animated", false), stickers, tray)
  }

  /** Writes manifest and files; [read] returns the bytes of one archive file name. */
  fun write(out: OutputStream, m: Manifest, read: (String) -> ByteArray) {
    ZipOutputStream(out).use { zip ->
      zip.putNextEntry(ZipEntry(MANIFEST))
      zip.write(manifestJson(m).toByteArray(Charsets.UTF_8))
      zip.closeEntry()
      val names = m.stickers.flatMap { listOfNotNull(it.fileName, it.soundFile) } + listOfNotNull(m.tray)
      names.distinct().forEach { name ->
        zip.putNextEntry(ZipEntry(name))
        zip.write(read(name))
        zip.closeEntry()
      }
    }
  }

  /** Reads and validates an archive; unknown entries are ignored. */
  fun read(input: InputStream): Contents {
    val raw = HashMap<String, ByteArray>()
    val seen = HashSet<String>()
    var manifestText: String? = null
    ZipInputStream(input).use { zip ->
      var entry = zip.nextEntry
      var count = 0
      while (entry != null) {
        if (++count > MAX_STICKERS * 2 + 10) throw InvalidPackException("Pack-Datei enthält zu viele Dateien.")
        if (!entry.isDirectory) {
          if (!seen.add(entry.name)) throw InvalidPackException("Pack-Datei enthält doppelte Dateien.")
          val limit = when {
            entry.name == MANIFEST -> MAX_MANIFEST_BYTES
            StickerSoundRules.isValidName(entry.name) -> StickerSoundRules.MAX_BYTES
            else -> MAX_FILE_BYTES
          }
          val bytes = readLimited(zip, limit)
          if (entry.name == MANIFEST) manifestText = String(bytes, Charsets.UTF_8) else raw[entry.name] = bytes
        }
        entry = zip.nextEntry
      }
    }
    val manifest =
      parseManifest(manifestText ?: throw InvalidPackException("Das ist keine Pack-Datei von Instant Sticker."))
    val files = HashMap<String, ByteArray>()
    val stickers = manifest.stickers.map { s ->
      val bytes = raw[s.fileName] ?: throw InvalidPackException("Pack-Datei ist unvollständig.")
      if (!isWebp(bytes)) throw InvalidPackException("Pack-Datei enthält ungültige Sticker.")
      files[s.fileName] = bytes
      val sound = s.soundFile?.takeIf { name ->
        raw[name]?.let { StickerSoundRules.check(name, it) is StickerSoundRules.Check.Ok } == true
      }
      sound?.let { files[it] = raw.getValue(it) }
      s.copy(soundFile = sound)
    }
    val tray = manifest.tray?.let { raw[it] }
    if (tray != null) files[manifest.tray!!] = tray
    return Contents(manifest.copy(stickers = stickers, tray = if (tray != null) manifest.tray else null), files)
  }

  private fun isWebp(b: ByteArray): Boolean =
    b.size > 12 &&
      b[0] == 'R'.code.toByte() &&
      b[1] == 'I'.code.toByte() &&
      b[2] == 'F'.code.toByte() &&
      b[3] == 'F'.code.toByte() &&
      b[8] == 'W'.code.toByte() &&
      b[9] == 'E'.code.toByte() &&
      b[10] == 'B'.code.toByte() &&
      b[11] == 'P'.code.toByte()

  private fun readLimited(input: InputStream, limit: Int): ByteArray {
    val out = ByteArrayOutputStream()
    val buf = ByteArray(16 * 1024)
    while (true) {
      val n = input.read(buf)
      if (n < 0) break
      if (out.size() + n > limit) throw InvalidPackException("Pack-Datei ist zu groß.")
      out.write(buf, 0, n)
    }
    return out.toByteArray()
  }
}
