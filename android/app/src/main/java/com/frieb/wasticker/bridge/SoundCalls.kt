package com.frieb.wasticker.bridge

import android.content.Context
import android.net.Uri
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap
import com.frieb.wasticker.media.SoundCodec
import com.frieb.wasticker.media.SoundMath
import com.frieb.wasticker.media.SoundPreview
import com.frieb.wasticker.media.SoundRecipe
import com.frieb.wasticker.packs.SoundCheckCache
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.StickerSoundRules
import com.frieb.wasticker.packs.setStickerSound
import com.frieb.wasticker.system.CrashLog
import java.io.File

/** Sticker sounds for JS: look at a source (waveform), build a finished sound, attach it to a saved sticker. */
internal object SoundCalls {
  private const val KEEP_BUILT = 8

  private fun workDir(context: Context) = File(context.cacheDir, "sticker_sounds").apply { mkdirs() }

  /** Whether [uriString] has sound, how long it is and its waveform in [buckets] peaks (0..1). */
  fun soundInfo(
    context: Context,
    uriString: String,
    buckets: Int,
  ): WritableMap {
    val samples = runCatching { SoundCodec.decode(context, Uri.parse(uriString)) }.getOrNull()
    val peaks = Arguments.createArray()
    val hasSound = samples != null && samples.isNotEmpty() && SoundMath.rmsDb(samples) > -70.0
    if (samples != null) SoundMath.waveform(samples, buckets).forEach { peaks.pushDouble(it.toDouble()) }
    return Arguments.createMap().apply {
      putBoolean("hasSound", hasSound)
      putDouble(
        "durationMs",
        if (samples ==
          null
        ) {
          0.0
        } else {
          SoundMath.durationMs(samples.size, SoundMath.RATE).toDouble()
        }
      )
      putArray("peaks", peaks)
    }
  }

  /** The recipe from JS's keys (see StickerSoundOptions in src/types.ts). */
  fun recipeOf(options: ReadableMap): SoundRecipe =
    SoundRecipe(
      startMs = options.optFloat("startMs", 0f).toLong(),
      endMs = options.optFloat("endMs", 10_000f).toLong(),
      volume = options.optFloat("volume", 100f).toInt(),
      speed = options.optFloat("speed", 1f).toDouble(),
      tempo = options.optCurve("tempoPoints"),
      levels = options.optCurve("volumePoints"),
      reverse = options.optBool("reverse", false),
      bounce = options.optBool("bounce", false),
      padStartMs = options.optFloat("padStartMs", 0f).toLong(),
      stretch = options.optFloat("stretch", 1f).toDouble(),
      lengthMs = options.optFloat("lengthMs", 0f).toLong(),
      fadeInMs = options.optFloat("fadeInMs", 0f).toLong(),
      fadeOutMs = options.optFloat("fadeOutMs", 0f).toLong(),
      normalize = options.optBool("normalize", true),
      denoise = options.optBool("denoise", false),
      pitch = options.optFloat("pitch", 0f).toInt(),
      clear = options.optBool("clear", false),
      effect = options.optString("effect"),
    )

  /** Copies a picked audio file into the cache (the picker's permission ends later); its file uri. */
  fun copyPickedSound(
    context: Context,
    uri: Uri,
  ): String {
    val ext =
      context.contentResolver.getType(uri)?.substringAfter('/')?.filter { it.isLetterOrDigit() }?.take(5) ?: "audio"
    val file = File(workDir(context), "src_${System.currentTimeMillis()}.$ext")
    val input = context.contentResolver.openInputStream(uri) ?: error("Datei nicht lesbar")
    input.use { stream -> file.outputStream().use { stream.copyTo(it) } }
    workDir(context)
      .listFiles()
      ?.filter { it.name.startsWith("src_") }
      ?.sortedByDescending { it.lastModified() }
      ?.drop(KEEP_BUILT)
      ?.forEach { it.delete() }
    return Uri.fromFile(file).toString()
  }

  /** Plays a sound (a built one, or any source) for the preview; stops the previous one. */
  fun playPreview(
    context: Context,
    uriString: String,
    loop: Boolean,
    volume: Float,
  ): Boolean {
    SoundPreview.play(context, Uri.parse(uriString), loop, volume)
    return true
  }

  /** Builds the sound from options.uri; null when the source has no sound. */
  fun buildStickerSound(
    context: Context,
    options: ReadableMap,
  ): WritableMap? {
    val uri = options.optString("uri") ?: return null
    val source = SoundCodec.decode(context, Uri.parse(uri)) ?: return null
    val samples = recipeOf(options).apply(source)
    if (samples.isEmpty()) return null
    val dir = workDir(context)
    val encoded = SoundCodec.encodeForSticker(samples, dir)
    val file = File.createTempFile("sound_", ".${encoded.extension}", dir)
    file.writeBytes(encoded.bytes)
    dir.listFiles()
      ?.filter { it.name.startsWith("sound_") }
      ?.sortedByDescending { it.lastModified() }
      ?.drop(KEEP_BUILT)
      ?.forEach { it.delete() }
    return Arguments.createMap().apply {
      putString("uri", Uri.fromFile(file).toString())
      putString("extension", encoded.extension)
      putDouble("durationMs", encoded.durationMs.toDouble())
      putDouble("sizeBytes", encoded.bytes.size.toDouble())
    }
  }

  /** The still-valid saved sound, never an arbitrary file path. */
  private fun savedSound(context: Context, packId: String, fileName: String): Pair<File, Long>? {
    val pack = StickerPackStore.loadPacks(context).firstOrNull { it.identifier == packId } ?: return null
    val name = pack.stickers.firstOrNull { it.fileName == fileName && !it.isPlaceholder }?.soundFile
      ?: return null
    if (!StickerSoundRules.isValidName(name)) return null
    val file = File(StickerPackStore.packDir(context, packId), name)
    val check = SoundCheckCache.check(file) as? StickerSoundRules.Check.Ok ?: return null
    return file to check.durationMs
  }

  fun stickerSound(context: Context, packId: String, fileName: String): WritableMap? {
    val (file, duration) = savedSound(context, packId, fileName) ?: return null
    return Arguments.createMap().apply {
      putString("uri", Uri.fromFile(file).toString())
      putDouble("durationMs", duration.toDouble())
    }
  }

  /** Stages the exact existing bytes before the editor may replace the old pack file. */
  fun stageStickerSound(context: Context, packId: String, fileName: String): String? =
    synchronized(StickerPackStore) {
      val (file, _) = savedSound(context, packId, fileName) ?: return@synchronized null
      val copy = File.createTempFile("keep_", ".${file.extension}", workDir(context))
      try {
        file.copyTo(copy, overwrite = true)
        workDir(context).listFiles()
          ?.filter { it.name.startsWith("keep_") && it != copy }
          ?.sortedByDescending { it.lastModified() }
          ?.drop(KEEP_BUILT)
          ?.forEach { it.delete() }
        Uri.fromFile(copy).toString()
      } catch (e: Exception) {
        copy.delete()
        throw e
      }
    }

  /** Keep a byte-identical copy in the app cache for Undo before deleting the pack's file. */
  fun removeWithUndo(context: Context, packId: String, fileName: String): String? =
    synchronized(StickerPackStore) {
      val (file, _) = savedSound(context, packId, fileName) ?: return@synchronized null
      val copy = File.createTempFile("undo_", ".${file.extension}", workDir(context))
      try {
        file.copyTo(copy, overwrite = true)
        StickerPackStore.setStickerSound(context, packId, fileName, null)
        workDir(context).listFiles()
          ?.filter { it.name.startsWith("undo_") && it != copy }
          ?.sortedByDescending { it.lastModified() }
          ?.drop(KEEP_BUILT)
          ?.forEach { it.delete() }
        Uri.fromFile(copy).toString()
      } catch (e: Exception) {
        copy.delete()
        throw e
      }
    }

  /** Undo only if the sticker still exists and has not acquired a new sound in the meantime. */
  fun restoreRemovedSound(context: Context, packId: String, fileName: String, uri: String): Boolean =
    synchronized(StickerPackStore) {
      val pack = StickerPackStore.loadPacks(context).firstOrNull { it.identifier == packId }
        ?: return@synchronized false
      val entry = pack.stickers.firstOrNull { it.fileName == fileName && !it.isPlaceholder }
        ?: return@synchronized false
      if (entry.soundFile != null) return@synchronized false
      val path = Uri.parse(uri).path ?: return@synchronized false
      val file = File(path)
      if (!file.name.startsWith("undo_")) return@synchronized false
      val restored = attachStickerSound(context, packId, fileName, uri)
      if (restored) file.delete()
      restored
    }

  /** Validates a staged or built sound before the pack transaction starts. */
  fun builtSoundFile(context: Context, uri: String): File {
    val path = requireNotNull(Uri.parse(uri).path) { "Ton-Datei fehlt." }
    val file = File(path).canonicalFile
    require(file.parentFile == workDir(context).canonicalFile) { "Ungültige Ton-Datei." }
    require(SoundCheckCache.check(file) is StickerSoundRules.Check.Ok) { "Ton-Datei ungültig oder fehlt." }
    return file
  }

  /**
   * Puts a built sound ([soundUri], a file from [buildStickerSound]) on a saved sticker, or removes it
   * (null). Returns false when the sound could not be added; the sticker itself stays as it is.
   */
  fun attachStickerSound(
    context: Context,
    packId: String,
    fileName: String,
    soundUri: String?,
  ): Boolean {
    if (soundUri == null) {
      StickerPackStore.setStickerSound(context, packId, fileName, null)
      return true
    }
    return try {
      val file = builtSoundFile(context, soundUri)
      val extension = file.extension.lowercase()
      StickerPackStore.setStickerSound(context, packId, fileName, file.readBytes(), extension)
      true
    } catch (e: Exception) {
      CrashLog.record(
        context,
        "sounds",
        "Ton nicht angehängt: ${e.message}",
        e.stackTraceToString(),
        markUnseen = false
      )
      false
    }
  }
}
