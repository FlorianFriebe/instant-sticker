package com.frieb.wasticker.bridge

import com.frieb.wasticker.system.StorageUsage
import java.io.File
import java.io.InputStream

/**
 * Media shared, dragged or caught into the app: copies it without leaving half-written files and
 * names, in words for the person, why it could not be opened (instead of failing silently).
 */
object SharedMediaFailure {
  const val STORAGE_LOW =
    "Dein Handy ist fast voll. Lösch ein paar Fotos, Videos oder Apps und teile die Datei nochmal."
  const val UNREADABLE =
    "Die Datei ließ sich nicht öffnen. Speichere sie zuerst auf dem Handy und versuch es nochmal."

  /** The message for a failed copy or inspection; [freeBytes] is the app volume's free space. */
  fun message(
    error: Throwable,
    freeBytes: Long,
  ): String = if (StorageUsage.isNoSpace(error, freeBytes)) STORAGE_LOW else UNREADABLE

  /**
   * Copies [input] to [target] through a staging file next to it. On any failure (full disk, the
   * other app revoking access mid-read) the staging file is removed and [target] is not created.
   */
  fun copyAtomically(
    input: InputStream,
    target: File,
  ): File {
    val staging = File(target.parentFile, target.name + ".part")
    try {
      staging.outputStream().use { out -> input.copyTo(out) }
      if (!staging.renameTo(target)) throw java.io.IOException("Datei konnte nicht abgelegt werden.")
      return target
    } catch (e: Throwable) {
      staging.delete()
      target.delete()
      throw e
    }
  }
}
