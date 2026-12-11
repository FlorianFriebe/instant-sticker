package com.frieb.wasticker.packs

import android.content.Context
import com.frieb.wasticker.render.WebpAnimMuxer
import java.io.File

/**
 * Caches static first-frame WebP stills for animated stickers under the app cache directory so
 * pack overview cards, the sort tray, and paused animated packs never spin up animated decoders.
 */
object StickerStillCache {

  const val CACHE_DIR_NAME = "sticker_stills"

  /** Folder holding cached still frames inside [cacheDir]. */
  fun rootDir(cacheDir: File): File = File(cacheDir, CACHE_DIR_NAME)

  /**
   * Returns a cached single-frame WebP for [stickerFile], extracting frame 0 on first access.
   * Returns null if [stickerFile] is missing or not a valid animated WebP.
   */
  fun ensureStill(context: Context, packId: String, stickerFile: File): File? =
    ensureStill(context.cacheDir, packId, stickerFile)

  /** Pure filesystem version of [ensureStill] for unit tests without a Context. */
  fun ensureStill(cacheDir: File, packId: String, stickerFile: File): File? {
    if (!stickerFile.isFile) return null
    val packStillDir = File(rootDir(cacheDir), packId)
    val target = File(packStillDir, stickerFile.name)
    if (target.isFile && target.length() > 0 && target.lastModified() >= stickerFile.lastModified()) {
      return target
    }
    val bytes = runCatching { stickerFile.readBytes() }.getOrNull() ?: return null
    val stillBytes = runCatching { WebpAnimMuxer.extractFirstFrameWebp(bytes) }.getOrNull() ?: return null
    if (!packStillDir.exists()) packStillDir.mkdirs()
    val tmp = File(packStillDir, "${stickerFile.name}.tmp")
    return try {
      tmp.writeBytes(stillBytes)
      if (!tmp.renameTo(target)) {
        target.writeBytes(stillBytes)
        tmp.delete()
      }
      target.setLastModified(stickerFile.lastModified().coerceAtLeast(1L))
      target
    } catch (_: Exception) {
      tmp.delete()
      null
    }
  }
}
