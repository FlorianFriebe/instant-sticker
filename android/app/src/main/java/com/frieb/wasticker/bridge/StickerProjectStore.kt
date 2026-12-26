/**
 * "Wieder bearbeiten": keeps the editor state (an EditorDraft as JSON) of each saved sticker with
 * private copies of the media it needs, so "Bearbeiten" in a pack opens it with every text, emoji
 * and line still changeable. Projects of stickers that no longer exist are removed.
 */
package com.frieb.wasticker.bridge

import android.content.Context
import android.net.Uri
import com.frieb.wasticker.media.VideoClip
import com.frieb.wasticker.packs.PackBackup
import com.frieb.wasticker.packs.PackTrash
import com.frieb.wasticker.packs.StickerPackStore
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileNotFoundException
import java.io.IOException
import java.security.MessageDigest

internal object StickerProjectStore {
  private val uriKeys = setOf("uri", "image", "cutoutUri", "refinedUri")
  private val safeName = Regex("[A-Za-z0-9._-]{1,120}")
  private const val FILE_NAME = PackBackup.PROJECT_JSON

  /** A project whose media is bigger than this is not kept (long videos): the sticker stays as it is. */
  private const val MAX_BYTES = 80L * 1024L * 1024L
  private class ProjectTooLarge : IOException()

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
  fun save(context: Context, packId: String, fileName: String, json: String): Boolean =
    runCatching { writeProject(context, packId, fileName, json) }.getOrDefault(false)

  /** Stickers exceeding the project budget can still be saved; I/O failures abort the pack commit. */
  @Synchronized
  fun stageForExport(
    context: Context,
    packId: String,
    fileName: String,
    json: String,
    recoveryId: String?
  ): (() -> Unit)? =
    if (writeProject(
        context,
        packId,
        fileName,
        json,
        recoveryId
      )
    ) {
      cleanup(checkNotNull(dirOf(context, packId, fileName)))
    } else {
      null
    }

  private fun writeProject(
    context: Context,
    packId: String,
    fileName: String,
    json: String,
    recoveryId: String? = null,
  ): Boolean {
    val target =
      dirOf(context, packId, fileName) ?: throw IOException("Ungültiger Speicherort für ein Sticker-Projekt.")
    val project = JSONObject(json)
    target.parentFile?.mkdirs()
    val staged = File(target.parentFile, ".$fileName.new")
    staged.deleteRecursively()
    staged.mkdirs()
    var bytes = 0L
    val ok = try {
      val copies = HashMap<String, String>()
      clipVideo(context, project, staged)?.let { (uri, clip) ->
        copies[uri] = "project:${clip.name}"
        bytes += clip.length()
      }
      visitUris(project) { raw ->
        val scheme = Uri.parse(raw).scheme
        if (scheme != "file" && scheme != "content") return@visitUris raw
        copies.getOrPut(raw) {
          val file = copy(context, staged, raw, MAX_BYTES - bytes, recoveryId)
          bytes += file.length()
          // Stored relative: the folder is renamed into place below.
          "project:${file.name}"
        }
      }
      File(staged, FILE_NAME).writeText(project.toString(), Charsets.UTF_8)
      if (!replace(target, staged)) throw IOException("Sticker-Projekt konnte nicht gespeichert werden.")
      true
    } catch (_: ProjectTooLarge) {
      false
    } finally {
      staged.deleteRecursively()
    }
    prune(context)
    return ok
  }

  /**
   * Videos: keeps only the trimmed part (plus [ProjectTimes.MARGIN_MS]) and moves the project's
   * times onto it. Null when there is nothing to gain or the video cannot be cut: then the whole
   * video is copied as before.
   */
  private fun clipVideo(context: Context, project: JSONObject, folder: File): Pair<String, File>? {
    val range = ProjectTimes.rangeOf(project) ?: return null
    val hash = MessageDigest.getInstance("SHA-256").digest(range.uri.toByteArray())
      .joinToString("") { "%02x".format(it) }
    val out = File(folder, "clip-${hash.take(40)}.mp4")
    return try {
      val clip = VideoClip.cut(context, Uri.parse(range.uri), range.fromMs, range.toMs, out)
      if (!out.isFile || out.length() == 0L) throw IOException("Video-Ausschnitt fehlt.")
      if (out.length() > MAX_BYTES) throw ProjectTooLarge()
      ProjectTimes.shift(project, clip.offsetMs, clip.durationMs)
      range.uri to out
    } catch (e: ProjectTooLarge) {
      throw e
    } catch (_: Exception) {
      out.delete()
      null
    }
  }

  /** The project of the sticker with media URIs pointing at its copies, or null (older sticker). */
  @Synchronized
  fun load(context: Context, packId: String, fileName: String): String? {
    val target = dirOf(context, packId, fileName) ?: return null
    if (!stickerExists(context, packId, fileName)) return null
    return try {
      val project = readProject(target.takeIf(File::isDirectory) ?: previous(target))
      if (project.optString("galleryUri").isBlank()) {
        project.put("galleryUri", project.getJSONObject("original").getString("uri"))
      }
      project.toString()
    } catch (_: Exception) {
      null
    }
  }

  /** Whether the sticker has a kept project (Drive sync uploads only those). */
  @Synchronized
  fun exists(context: Context, packId: String, fileName: String): Boolean {
    val target = dirOf(context, packId, fileName) ?: return false
    return File(target, FILE_NAME).isFile || File(previous(target), FILE_NAME).isFile
  }

  /** Copies only app-private project files, while a concurrent editor save cannot replace them. */
  @Synchronized
  fun backupFiles(context: Context, packId: String, fileName: String, write: (String, File) -> Unit) {
    val target = dirOf(context, packId, fileName) ?: return
    val dir = target.takeIf(File::isDirectory) ?: previous(target)
    if (!dir.isDirectory) return
    val files = dir.listFiles()?.filter { it.isFile && safeName.matches(it.name) && !it.name.startsWith(".") }
      ?: throw IOException("Projektdateien konnten nicht gelesen werden.")
    if (files.sumOf(File::length) > PackBackup.MAX_PROJECT_BYTES ||
      File(dir, FILE_NAME).length() > PackBackup.MAX_PROJECT_JSON_BYTES
    ) {
      throw IOException("Projekt zu groß.")
    }
    files.forEach { write(it.name, it) }
  }

  /** Stage an independent project for a new sticker before its pack index is committed. */
  @Synchronized
  fun copyForSticker(
    context: Context,
    packId: String,
    fileName: String,
    targetPackId: String,
    targetName: String,
  ): (() -> Unit)? {
    val target = checkNotNull(dirOf(context, targetPackId, targetName))
    try {
      backupFiles(context, packId, fileName) { name, source ->
        if (!target.isDirectory && !target.mkdirs()) throw IOException("Projektordner konnte nicht angelegt werden.")
        source.copyTo(File(target, name))
      }
    } catch (e: Exception) {
      target.deleteRecursively()
      throw e
    }
    return if (target.isDirectory) cleanup(target) else null
  }

  private fun cleanup(target: File): () -> Unit = { synchronized(this) { target.deleteRecursively() } }

  /** Validate all archived project references before the restore preview permits any pack changes. */
  fun prepareBackup(dir: File) {
    val file = File(dir, FILE_NAME)
    val project = readProject(dir, fromBackup = true)
    if (project.optInt("version") != 1 || project.optJSONObject("original") == null) {
      throw IOException("Das gesicherte Sticker-Projekt ist ungültig.")
    }
    project.remove("galleryUri")
    file.writeText(project.toString(), Charsets.UTF_8)
  }

  @Synchronized
  fun restoreBackup(context: Context, packId: String, sticker: String, dir: File) {
    val target = dirOf(context, packId, sticker)
      ?: throw IOException("Ungültiger Speicherort für ein Sticker-Projekt.")
    val parent = checkNotNull(target.parentFile)
    if (!stickerExists(context, packId, sticker) || (!parent.isDirectory && !parent.mkdirs()) || !replace(target, dir)
    ) {
      throw IOException("Sticker-Projekt konnte nicht übernommen werden.")
    }
  }

  private fun readProject(dir: File, fromBackup: Boolean = false): JSONObject {
    val project = JSONObject(File(dir, FILE_NAME).readText(Charsets.UTF_8))
    visitUris(project) { raw ->
      if (!raw.startsWith("project:")) {
        if (fromBackup && !raw.startsWith("data:")) {
          throw IOException("Ein gesichertes Projekt verweist auf eine externe Datei.")
        }
        return@visitUris raw
      }
      val name = raw.removePrefix("project:")
      val media = File(dir, name)
      if (!safeName.matches(name) || name.startsWith(".") || name == FILE_NAME || !media.isFile) {
        throw IOException("Datei des Projekts fehlt.")
      }
      if (fromBackup) raw else Uri.fromFile(media).toString()
    }
    return project
  }

  private fun previous(target: File) = File(target.parentFile, ".${target.name}.previous")

  private fun replace(target: File, staged: File): Boolean {
    val previous = previous(target)
    if (target.exists()) {
      if (!previous.deleteRecursively() || !target.renameTo(previous)) return false
    }
    if (!staged.renameTo(target)) {
      if (previous.exists()) previous.renameTo(target)
      return false
    }
    previous.deleteRecursively()
    return true
  }

  /** Removes the projects of deleted stickers and packs; one in the trash keeps its project until it is gone for good. */
  @Synchronized
  fun prune(context: Context) {
    val inTrash = PackTrash.stickerFiles(context).map { it.name }.toSet()
    root(context).listFiles()?.forEach { packFolder ->
      packFolder.listFiles()?.forEach { project ->
        val sticker = if (project.name.startsWith(".") && project.name.endsWith(".previous")) {
          project.name.removePrefix(".").removeSuffix(".previous")
        } else {
          project.name
        }
        if (!sticker.startsWith(".") && sticker !in inTrash && !stickerExists(context, packFolder.name, sticker)) {
          project.deleteRecursively()
        }
      }
      if (packFolder.list()?.isEmpty() == true) packFolder.delete()
    }
  }

  private fun stickerExists(context: Context, packId: String, fileName: String): Boolean =
    File(File(StickerPackStore.rootDir(context), packId), fileName).isFile

  private fun copy(context: Context, folder: File, raw: String, remaining: Long, recoveryId: String?): File {
    val uri = Uri.parse(raw)
    val hash = MessageDigest.getInstance("SHA-256").digest(raw.toByteArray()).joinToString("") { "%02x".format(it) }
    val suffix = uri.lastPathSegment?.substringAfterLast('.', "")?.takeIf { it.matches(Regex("[a-zA-Z0-9]{1,8}")) }
    val target = File(folder, if (suffix == null) hash.take(40) else "${hash.take(40)}.$suffix")
    if (target.isFile) return target
    val input = try {
      context.contentResolver.openInputStream(uri) ?: throw FileNotFoundException("Bild oder Video fehlt.")
    } catch (e: FileNotFoundException) {
      recoveryId?.let { EditorDraftStore.openPinnedAsset(context, it, uri) } ?: throw e
    }
    input.use { inp ->
      target.outputStream().use { out ->
        val buffer = ByteArray(DEFAULT_BUFFER_SIZE)
        var total = 0L
        while (true) {
          val count = inp.read(buffer)
          if (count < 0) break
          total += count
          if (total > remaining) throw ProjectTooLarge()
          out.write(buffer, 0, count)
        }
        if (total == 0L) throw IOException("Bild oder Video ist leer.")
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
