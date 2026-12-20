package com.frieb.wasticker.packs

import android.content.Context
import com.frieb.wasticker.packs.StickerPackStore.PackRecord
import com.frieb.wasticker.system.CrashLog
import java.io.File

/**
 * Sticker sounds in the pack store: put a sound next to a sticker, take it away, and tell the
 * ContentProvider which sounds WhatsApp may get (only ones that pass [StickerSoundRules]).
 */

/**
 * Name of a new sound file for sticker [fileName], e.g. "st_1_2.webp" -> "st_1_2_s1734.opus". The
 * stamp makes every version a new file, so the old one stays valid until the index points elsewhere.
 */
internal fun soundFileNameFor(
  fileName: String,
  extension: String,
  stamp: Long,
): String = fileName.substringBeforeLast('.') + "_s" + stamp + "." + extension.lowercase()

/**
 * Sets ([soundBytes] with [extension] "opus" or "m4a") or removes (null) the sound of a sticker.
 * Throws IllegalArgumentException when the sound breaks WhatsApp's rules, so a bad file never
 * reaches the pack. WhatsApp reloads the pack because imageDataVersion goes up.
 */
fun StickerPackStore.setStickerSound(
  context: Context,
  packId: String,
  fileName: String,
  soundBytes: ByteArray?,
  extension: String = "opus",
): List<PackRecord> =
  synchronized(this) {
    val packs = loadPacks(context)
    val pack = packs.firstOrNull { it.identifier == packId } ?: return@synchronized packs
    val idx = pack.stickers.indexOfFirst { it.fileName == fileName && !it.isPlaceholder }
    if (idx < 0) return@synchronized packs
    val entry = pack.stickers[idx]
    if (soundBytes == null && entry.soundFile == null) return@synchronized packs
    val dir = packDir(context, pack.identifier)

    val written =
      soundBytes?.let { bytes ->
        val name = soundFileNameFor(fileName, extension, System.currentTimeMillis())
        val check = StickerSoundRules.check(name, bytes)
        require(check is StickerSoundRules.Check.Ok) {
          "Ton passt nicht zu WhatsApp: ${(check as StickerSoundRules.Check.Bad).reason}"
        }
        File(dir, name).apply { writeBytes(bytes) }
      }
    try {
      pack.stickers[idx] = entry.copy(soundFile = written?.name)
      // A new sound is a fresh attempt: WhatsApp gets the pack's sounds again.
      if (written != null) pack.soundsMuted = false
      pack.imageDataVersion += 1L
      savePacks(context, packs)
    } catch (e: Throwable) {
      written?.delete()
      throw e
    }
    entry.soundFile?.let { if (it != written?.name) File(dir, it).delete() }
    notifyProviderChanged(context, pack.identifier)
    return@synchronized packs
  }

/**
 * Serves [packId] to WhatsApp without sounds ([muted]) or with them again. The stickers keep their
 * sounds in the app; imageDataVersion goes up so WhatsApp reloads the pack. False if the pack is missing.
 */
fun StickerPackStore.setPackSoundsMuted(
  context: Context,
  packId: String,
  muted: Boolean,
): Boolean =
  synchronized(this) {
    val packs = loadPacks(context)
    val pack = packs.firstOrNull { it.identifier == packId } ?: return@synchronized false
    if (pack.soundsMuted == muted) return@synchronized true
    pack.soundsMuted = muted
    pack.imageDataVersion += 1L
    savePacks(context, packs)
    notifyProviderChanged(context, pack.identifier)
    true
  }

/**
 * One log line per sound of [pack] (name, format, size, length or reason), written to the crash log
 * together with WhatsApp's [validationError] so a refused pack can be diagnosed from the report.
 */
internal fun soundReport(
  dir: File,
  pack: PackRecord,
  validationError: String,
): String {
  val lines =
    pack.stickers.mapNotNull { s ->
      val name = s.soundFile ?: return@mapNotNull null
      val file = File(dir, name)
      val result =
        if (file.isFile) StickerSoundRules.check(name, file.readBytes()) else StickerSoundRules.Check.Bad("Fehlt")
      val verdict =
        when (result) {
          is StickerSoundRules.Check.Ok -> "ok ${result.durationMs} ms"
          is StickerSoundRules.Check.Bad -> result.reason
        }
      "$name: ${file.extension}, ${file.length()} B, $verdict"
    }
  val muted = if (pack.soundsMuted) " (ohne Ton)" else ""
  return (listOf("WhatsApp validation_error: $validationError$muted") + lines).joinToString("\n")
}

/**
 * The sound name WhatsApp gets for [soundFile] in [dir]: the name when the file exists and passes
 * [StickerSoundRules], otherwise "" (the sticker then plays without sound, the pack stays valid).
 * A refused sound is written to the log once.
 */
internal fun servableSoundName(
  context: Context?,
  dir: File,
  soundFile: String?,
): String {
  if (soundFile.isNullOrBlank() || !StickerSoundRules.isValidName(soundFile)) return ""
  val result =
    SoundCheckCache.check(File(dir, soundFile)) { bad ->
      context?.let {
        CrashLog.record(it, "sounds", "Ton ausgelassen: $soundFile (${bad.reason})", null, markUnseen = false)
      }
    }
  return if (result is StickerSoundRules.Check.Ok) soundFile else ""
}

/** Copies a validated sound alongside a newly named sticker. */
internal fun copyStickerSound(srcDir: File, soundFile: String?, destDir: File, stickerName: String): String? {
  val sourceName = servableSoundName(null, srcDir, soundFile).ifEmpty { return null }
  val source = File(srcDir, sourceName)
  val prefix = stickerName.substringBeforeLast('.').take(50) + "_s_"
  val target = File.createTempFile(prefix, "." + source.extension, destDir)
  try {
    source.copyTo(target, overwrite = true)
    return target.name
  } catch (e: Exception) {
    target.delete()
    throw e
  }
}

/** Remembers checks by path, size and time, so WhatsApp's frequent queries don't re-read every sound. */
internal object SoundCheckCache {
  private const val MAX_ENTRIES = 256

  private data class Key(
    val path: String,
    val length: Long,
    val modified: Long,
  )

  private val results = HashMap<Key, StickerSoundRules.Check>()

  /** Result for [file]; [onRefused] runs only when a file is found bad for the first time. */
  @Synchronized
  fun check(
    file: File,
    onRefused: (StickerSoundRules.Check.Bad) -> Unit = {},
  ): StickerSoundRules.Check {
    if (!file.isFile) return StickerSoundRules.Check.Bad("Fehlt")
    val key = Key(file.path, file.length(), file.lastModified())
    results[key]?.let { return it }
    val result =
      if (file.length() > StickerSoundRules.MAX_BYTES) {
        StickerSoundRules.Check.Bad("Zu groß")
      } else {
        StickerSoundRules.check(file.name, file.readBytes())
      }
    if (results.size >= MAX_ENTRIES) results.clear()
    results[key] = result
    if (result is StickerSoundRules.Check.Bad) onRefused(result)
    return result
  }
}
