package com.frieb.wasticker.packs

import java.io.File
import java.io.IOException
import java.security.DigestInputStream
import java.security.MessageDigest

/** Groups byte-identical sticker files using their size and SHA-256 digest. */
internal object StickerDuplicates {
  fun find(files: Map<String, File>): List<List<String>> =
    files.entries
      .filter { it.value.isFile }
      .groupBy { it.value.length() }
      .values
      .filter { it.size > 1 }
      .flatMap { sameSize ->
        sameSize.mapNotNull { (key, file) -> digest(file)?.let { it to key } }
          .groupBy({ it.first }, { it.second })
          .values
          .filter { it.size > 1 }
      }
      .sortedByDescending { it.size }

  private fun digest(file: File): List<Byte>? = try {
    val digest = MessageDigest.getInstance("SHA-256")
    DigestInputStream(file.inputStream().buffered(), digest).use { input ->
      val buffer = ByteArray(DEFAULT_BUFFER_SIZE)
      while (input.read(buffer) != -1) Unit
    }
    digest.digest().toList()
  } catch (_: IOException) {
    // A concurrent pack update can remove a file after we read the pack index.
    null
  }
}
