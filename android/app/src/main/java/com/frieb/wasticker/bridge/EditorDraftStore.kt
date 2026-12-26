/** Stores one recoverable editor session and the media it needs in private app storage. */
package com.frieb.wasticker.bridge

import android.content.Context
import android.net.Uri
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.security.MessageDigest

internal object EditorDraftStore {
  private val uriKeys = setOf("uri", "image", "cutoutUri", "refinedUri")
  private val idPattern = Regex("[a-z0-9-]{1,80}")
  private val retired = mutableSetOf<String>()
  private var loadedAssets = emptySet<String>()
  private const val FILE_NAME = "draft.json"

  private fun root(context: Context) = File(context.noBackupFilesDir, "editor-recovery")

  @Synchronized
  fun save(context: Context, json: String) {
    val draft = JSONObject(json)
    val id = draft.getString("id")
    require(idPattern.matches(id) && draft.getInt("version") == 1)
    if (id in retired) return
    val root = root(context)
    val assets = File(root, id)
    assets.mkdirs()
    // Rewrite only media fields, leaving user text and the gallery deletion URI intact.
    val referenced = mutableSetOf<String>()
    visitUris(draft) { uri -> pin(context, assets, uri).also { referenced.add(it) } }
    val staged = File(root, "$FILE_NAME.new")
    try {
      staged.outputStream().use {
        it.write(draft.toString().toByteArray(Charsets.UTF_8))
        it.fd.sync()
      }
      replace(staged, File(root, FILE_NAME))
    } finally {
      staged.delete()
    }
    pruneOtherSessions(root, id)
    pruneAssets(assets, referenced + loadedAssets)
  }

  @Synchronized
  fun load(context: Context): String? {
    val root = root(context)
    val draft = read(root)
    if (draft == null) {
      loadedAssets = emptySet()
      pruneOtherSessions(root, null)
      return null
    }
    val id = draft.optString("id")
    if (!idPattern.matches(id) || draft.optInt("version") != 1) return null
    val assets = File(root, id)
    val referenced = mutableSetOf<String>()
    visitUris(draft) { uri ->
      val file = Uri.parse(uri).path?.let(::File)
      if (file == null || file.parentFile != assets || !file.isFile || file.length() == 0L) {
        throw IOException("Eine Datei für die letzte Bearbeitung fehlt.")
      }
      uri.also { referenced.add(it) }
    }
    loadedAssets = referenced
    pruneAssets(assets, referenced)
    return draft.toString()
  }

  /** Retires the snapshot before JS is told that export succeeded. Live previews may still read its media. */
  @Synchronized
  fun retire(context: Context, id: String) {
    if (!idPattern.matches(id)) return
    retired.add(id)
    val root = root(context)
    if (read(root)?.optString("id") == id) {
      val file = File(root, FILE_NAME)
      if (!file.delete() && file.exists()) throw IOException("Bearbeitung konnte nicht entfernt werden.")
    }
  }

  @Synchronized
  fun discard(context: Context, id: String) {
    retire(context, id)
    if (idPattern.matches(id)) File(root(context), id).deleteRecursively()
  }

  /** Opens this session's private copy when Android has evicted the working cache file. */
  @Synchronized
  fun openPinnedAsset(context: Context, id: String, uri: Uri): InputStream? =
    existingPinnedAsset(context, id, uri)?.inputStream()

  /** Gives the renderer a usable local path if the original working file is gone. */
  @Synchronized
  fun pinnedAssetUri(context: Context, id: String, uri: Uri): Uri? =
    existingPinnedAsset(context, id, uri)?.let(Uri::fromFile)

  private fun existingPinnedAsset(context: Context, id: String, uri: Uri): File? {
    if (!idPattern.matches(id) || id in retired) return null
    val file = pinnedFile(File(root(context), id), uri)
    return file.takeIf { it.isFile && it.length() > 0L }
  }

  private fun read(root: File): JSONObject? {
    val file = File(root, FILE_NAME)
    if (!file.exists()) return null
    return JSONObject(file.readText())
  }

  private fun pruneOtherSessions(root: File, id: String?) {
    root.listFiles()?.filter { it.isDirectory && it.name != id && !isOpen(it) }?.forEach { it.deleteRecursively() }
  }

  /** The editor still shows recovered media from [folder]: saving gives the session a new id, not new files. */
  private fun isOpen(folder: File) = loadedAssets.any { Uri.parse(it).path?.let(::File)?.parentFile == folder }

  private fun pruneAssets(folder: File, referenced: Set<String>) {
    folder.listFiles()?.filter { it.isFile && Uri.fromFile(it).toString() !in referenced }?.forEach { it.delete() }
  }

  private fun pin(context: Context, assets: File, raw: String): String {
    val uri = Uri.parse(raw)
    val local = uri.path?.let(::File)
    if (uri.scheme == "file" && local?.parentFile == assets && local.isFile && local.length() > 0) return raw
    require(uri.scheme == "file" || uri.scheme == "content")
    val target = pinnedFile(assets, uri)
    if (!target.exists()) {
      val staged = File(assets, ".${target.name}.new")
      try {
        val source = context.contentResolver.openInputStream(uri) ?: throw IOException("Bild oder Video fehlt.")
        source.use { input ->
          staged.outputStream().use { output ->
            if (input.copyTo(output) == 0L) throw IOException("Bild oder Video ist leer.")
            output.fd.sync()
          }
        }
        replace(staged, target)
      } finally {
        staged.delete()
      }
    }
    return Uri.fromFile(target).toString()
  }

  private fun pinnedFile(assets: File, uri: Uri): File {
    val hash = MessageDigest.getInstance("SHA-256").digest(uri.toString().toByteArray()).joinToString("") {
      "%02x".format(it)
    }
    val suffix = uri.lastPathSegment?.substringAfterLast('.', "")?.takeIf { it.matches(Regex("[a-zA-Z0-9]{1,8}")) }
    return File(assets, if (suffix == null) hash else "$hash.$suffix")
  }

  private fun visitUris(value: Any?, transform: (String) -> String) {
    when (value) {
      is JSONObject -> value.keys().forEach { key ->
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

  private fun replace(staged: File, target: File) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Files.move(staged.toPath(), target.toPath(), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING)
    } else if (!staged.renameTo(target)) {
      throw IOException("Bearbeitung konnte nicht gespeichert werden.")
    }
  }
}
