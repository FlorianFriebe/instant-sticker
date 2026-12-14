/**
 * "Wieder bearbeiten": keeps the editor state (an EditorDraft as JSON) of each saved sticker with
 * private copies of the media it needs, so "Bearbeiten" in a pack opens it with every text, emoji
 * and line still changeable. Projects of stickers that no longer exist are removed.
 */
package com.frieb.wasticker.bridge

import android.content.Context
import android.net.Uri
import com.frieb.wasticker.packs.StickerPackStore
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.security.MessageDigest

internal object StickerProjectStore {
  private val uriKeys = setOf("uri", "image", "cutoutUri", "refinedUri")
  private val safeName = Regex("[A-Za-z0-9._-]{1,120}")
  private const val FILE_NAME = "project.json"

  /** A project whose media is bigger than this is not kept (long videos): the sticker stays as it is. */
  private const val MAX_BYTES = 80L * 1024L * 1024L

  private fun root(context: Context) = File(context.filesDir, "sticker-projects")

  private fun dirOf(context: Context, packId: String, fileName: String): File? {
    if (!safeName.matches(packId) ||
      !safeName.matches(fileName) ||
      packId.startsWith(".") ||
      fileName.startsWith(".")
    ) {
      return null
    }
    return File(File(root(context), packId), fileName)
  }

  /** Stores [json] for the sticker; false when it could not be kept (too big, media missing). */
  @Synchronized
  fun save(context: Context, packId: String, fileName: String, json: String): Boolean {
    val target = dirOf(context, packId, fileName) ?: return false
    val project = JSONObject(json)
    target.parentFile?.mkdirs()
    val staged = File(target.parentFile, ".$fileName.new")
    staged.deleteRecursively()
    staged.mkdirs()
    var bytes = 0L
    val ok = try {
      val copies = HashMap<String, String>()
      visitUris(project) { raw ->
        val scheme = Uri.parse(raw).scheme
        if (scheme != "file" && scheme != "content") return@visitUris raw
        copies.getOrPut(raw) {
          val file = copy(context, staged, raw)
          bytes += file.length()
          if (bytes > MAX_BYTES) throw IOException("Projekt zu groß")
          // Stored relative: the folder is renamed into place below.
          "project:${file.name}"
        }
      }
      File(staged, FILE_NAME).writeText(project.toString(), Charsets.UTF_8)
      target.deleteRecursively()
      staged.renameTo(target)
    } catch (_: Exception) {
      false
    } finally {
      staged.deleteRecursively()
    }
    prune(context)
    return ok
  }

  /** The project of the sticker with media URIs pointing at its copies, or null (older sticker). */
  @Synchronized
  fun load(context: Context, packId: String, fileName: String): String? {
    val dir = dirOf(context, packId, fileName) ?: return null
    val file = File(dir, FILE_NAME)
    if (!file.isFile || !stickerExists(context, packId, fileName)) return null
    return try {
      val project = JSONObject(file.readText(Charsets.UTF_8))
      visitUris(project) { raw ->
        if (!raw.startsWith("project:")) return@visitUris raw
        val name = raw.removePrefix("project:")
        val media = File(dir, name)
        if (!safeName.matches(name) || !media.isFile) {
          throw IOException("Datei des Projekts fehlt")
        }
        Uri.fromFile(media).toString()
      }
      project.toString()
    } catch (_: Exception) {
      null
    }
  }

  /** Removes the projects of deleted stickers and packs. */
  @Synchronized
  fun prune(context: Context) {
    root(context).listFiles()?.forEach { packFolder ->
      packFolder.listFiles()?.forEach { project ->
        if (!project.name.startsWith(".") && !stickerExists(context, packFolder.name, project.name)) {
          project.deleteRecursively()
        }
      }
      if (packFolder.list()?.isEmpty() == true) packFolder.delete()
    }
  }

  private fun stickerExists(context: Context, packId: String, fileName: String): Boolean =
    File(File(StickerPackStore.rootDir(context), packId), fileName).isFile

  private fun copy(context: Context, folder: File, raw: String): File {
    val uri = Uri.parse(raw)
    val hash = MessageDigest.getInstance("SHA-256").digest(raw.toByteArray()).joinToString("") { "%02x".format(it) }
    val suffix = uri.lastPathSegment?.substringAfterLast('.', "")?.takeIf { it.matches(Regex("[a-zA-Z0-9]{1,8}")) }
    val target = File(folder, if (suffix == null) hash.take(40) else "${hash.take(40)}.$suffix")
    if (target.isFile) return target
    val input = context.contentResolver.openInputStream(uri) ?: throw IOException("Bild oder Video fehlt.")
    input.use { inp ->
      target.outputStream().use { out ->
        if (inp.copyTo(out) == 0L) throw IOException("Bild oder Video ist leer.")
      }
    }
    return target
  }

  private fun visitUris(value: Any?, transform: (String) -> String) {
    when (value) {
      is JSONObject -> value.keys().asSequence().toList().forEach { key ->
        val child = value.get(key)
        if (key in uriKeys && child is String && child.isNotBlank()) {
          value.put(key, transform(child))
        } else {
          visitUris(child, transform)
        }
      }
      is JSONArray -> (0 until value.length()).forEach { visitUris(value.get(it), transform) }
    }
  }
}
