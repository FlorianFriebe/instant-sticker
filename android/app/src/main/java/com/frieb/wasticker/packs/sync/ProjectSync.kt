package com.frieb.wasticker.packs.sync

import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.security.MessageDigest
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

/**
 * Google-Drive-Sync of "Wieder bearbeiten" projects. A project is named after the SHA-256 of its
 * sticker's bytes, so it finds its sticker on every device whatever the local file name is, and a
 * re-edited sticker (new bytes) gets a new project file. Pure JVM: plan, zip and unzip are tested
 * with JUnit; [PackSync] does the Drive and file work.
 */
internal object ProjectSync {
  private const val PREFIX = "project-"
  private const val SUFFIX = ".zip"
  private val keyPattern = Regex("[0-9a-f]{40}")
  private val safeName = Regex("[A-Za-z0-9._-]{1,120}")

  /** Bigger projects (long videos) stay on the device: Drive space is the person's own. */
  const val MAX_BYTES = 25L * 1024L * 1024L
  private const val MAX_FILES = 64

  fun key(stickerBytes: ByteArray): String =
    MessageDigest.getInstance("SHA-256").digest(stickerBytes).joinToString("") { "%02x".format(it) }.take(40)

  fun fileName(key: String) = "$PREFIX$key$SUFFIX"

  /** The key of a Drive file name, or null for every other file (packs, index). */
  fun keyOf(name: String): String? =
    name.takeIf { it.startsWith(PREFIX) && it.endsWith(SUFFIX) }
      ?.removePrefix(PREFIX)?.removeSuffix(SUFFIX)
      ?.takeIf(keyPattern::matches)

  class Plan(val upload: List<String>, val download: List<String>, val delete: List<String>)

  /**
   * [local]: key of every local sticker -> whether it has a project here. [remote]: keys on Drive.
   * Deletes only run after a complete pack sync ([complete]); then every sticker on Drive is also here.
   */
  fun plan(local: Map<String, Boolean>, remote: Set<String>, complete: Boolean): Plan = Plan(
    upload = local.filter { it.value && it.key !in remote }.keys.sorted(),
    download = local.filter { !it.value && it.key in remote }.keys.sorted(),
    delete = if (complete) (remote - local.keys).sorted() else emptyList(),
  )

  /** The project folder's files as one ZIP; null when it is too big for Drive. */
  fun zip(files: List<Pair<String, File>>): ByteArray? {
    if (files.isEmpty() || files.size > MAX_FILES || files.sumOf { it.second.length() } > MAX_BYTES) return null
    return ByteArrayOutputStream().also { out ->
      ZipOutputStream(out).use { zip ->
        for ((name, file) in files.sortedBy { it.first }) {
          require(safeName.matches(name) && !name.startsWith("."))
          zip.putNextEntry(ZipEntry(name))
          file.inputStream().use { it.copyTo(zip) }
          zip.closeEntry()
        }
      }
    }.toByteArray()
  }

  /** Writes a downloaded project into [dir] (new, empty); throws on anything unexpected. */
  fun unzip(bytes: ByteArray, dir: File) {
    if (!dir.mkdirs() && !dir.isDirectory) throw IOException("Projektordner nicht anlegbar.")
    var total = 0L
    var count = 0
    ZipInputStream(ByteArrayInputStream(bytes)).use { zip ->
      while (true) {
        val entry = zip.nextEntry ?: break
        val name = entry.name
        if (entry.isDirectory || !safeName.matches(name) || name.startsWith(".") || ++count > MAX_FILES) {
          throw IOException("Ungültiges Projekt in Google Drive.")
        }
        val target = File(dir, name)
        if (target.exists()) throw IOException("Ungültiges Projekt in Google Drive.")
        target.outputStream().use { out ->
          val buffer = ByteArray(DEFAULT_BUFFER_SIZE)
          while (true) {
            val n = zip.read(buffer)
            if (n < 0) break
            total += n
            if (total > MAX_BYTES) throw IOException("Projekt in Google Drive ist zu groß.")
            out.write(buffer, 0, n)
          }
        }
      }
    }
    if (count == 0) throw IOException("Leeres Projekt in Google Drive.")
  }
}
