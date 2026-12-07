package com.frieb.wasticker.packs

import android.content.Context
import android.net.Uri
import java.io.File

/** "Pack empfangen": a received pack file, validated and unpacked into the cache until the user decides. */
object IncomingPack {

  /** MIME types under which chat apps hand over our ".stickerpack.zip" files. */
  val MIME_TYPES = setOf("application/zip", "application/x-zip-compressed", "application/octet-stream")

  class Staged(val manifest: PackArchive.Manifest, val dir: File, val totalBytes: Long)

  @Volatile
  var staged: Staged? = null
    private set

  @Volatile
  var lastError: String? = null
    private set

  private fun stageDir(context: Context) = File(context.cacheDir, "incoming_pack")

  /** Reads [uri], validates it and stages it. Returns false (and sets [lastError]) if it is not a valid pack. Blocking. */
  fun stage(context: Context, uri: Uri): Boolean {
    discard(context)
    return try {
      val contents = context.contentResolver.openInputStream(uri)?.use { PackArchive.read(it) }
        ?: throw PackArchive.InvalidPackException("Datei nicht lesbar.")
      val dir = stageDir(context).apply { mkdirs() }
      contents.files.forEach { (name, bytes) -> File(dir, name).writeBytes(bytes) }
      staged = Staged(contents.manifest, dir, contents.files.values.sumOf { it.size.toLong() })
      lastError = null
      true
    } catch (e: Exception) {
      lastError = (e as? PackArchive.InvalidPackException)?.message ?: "Das ist keine gültige Pack-Datei."
      false
    }
  }

  /** Imports the staged pack and returns the new pack id. */
  fun accept(context: Context): String {
    val s = staged ?: throw IllegalStateException("Kein empfangenes Pack.")
    val id = StickerPackStore.importPack(context, s.manifest, s.dir)
    discard(context)
    return id
  }

  fun discard(context: Context) {
    staged = null
    lastError = null
    stageDir(context).deleteRecursively()
  }
}
