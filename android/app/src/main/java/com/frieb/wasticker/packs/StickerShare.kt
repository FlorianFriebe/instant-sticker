package com.frieb.wasticker.packs

import android.content.ClipData
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.core.content.FileProvider
import com.frieb.wasticker.bridge.StickerProjectStore
import com.frieb.wasticker.render.GifEncoder
import com.frieb.wasticker.render.WebpAnimMuxer
import java.io.File
import java.util.UUID

/** "Sticker teilen": export one pack sticker as sticker (WebP), GIF or image (PNG). */
object StickerShare {

  enum class Format(val ext: String, val mime: String) {
    STICKER("webp", "image/webp"),
    GIF("gif", "image/gif"),
    IMAGE("png", "image/png"),
    SOUND_VIDEO("mp4", "video/mp4");

    companion object {
      fun from(value: String?): Format = when (value) {
        "gif" -> GIF
        "image" -> IMAGE
        "soundVideo" -> SOUND_VIDEO
        else -> STICKER
      }
    }
  }

  /** Share targets by key; "more" opens the system chooser. */
  val TARGET_PACKAGES = mapOf(
    "whatsapp" to listOf("com.whatsapp", "com.whatsapp.w4b"),
    "telegram" to listOf("org.telegram.messenger", "org.telegram.messenger.web")
  )

  fun authority(context: Context) = "${context.packageName}.share"

  /** Writes each sticker in [format] to a fresh share cache folder, in order. Blocking. */
  fun exportAll(
    context: Context,
    packId: String,
    fileNames: List<String>,
    format: Format,
    background: Int = Color.DKGRAY,
  ): List<File> {
    require(fileNames.isNotEmpty()) { "Keine Sticker ausgewählt." }
    val dir = freshShareDir(context)
    val stamp = System.currentTimeMillis()
    try {
      return fileNames.mapIndexed { i, name ->
        val suffix = if (fileNames.size == 1) "" else "_${i + 1}"
        val sourceDir = StickerPackStore.packDir(context, packId)
        val source = File(sourceDir, name)
        val out = File(dir, "sticker_$stamp$suffix.${format.ext}")
        if (format == Format.SOUND_VIDEO) {
          val pack = StickerPackStore.loadPacks(context).firstOrNull { it.identifier == packId }
          val soundName = pack?.stickers?.firstOrNull { it.fileName == name && !it.isPlaceholder }?.soundFile
          require(soundName != null && StickerSoundRules.isValidName(soundName)) { "Sticker hat keinen Ton." }
          val soundFile = File(sourceDir, soundName)
          val check = SoundCheckCache.check(soundFile) as? StickerSoundRules.Check.Ok
            ?: error("Sticker hat keinen gültigen Ton.")
          StickerVideoShare.export(context, source, soundFile, check.durationMs, background, out)
          out
        } else {
          exportTo(source, out, format)
        }
      }
    } catch (e: Exception) {
      dir.deleteRecursively()
      throw e
    }
  }

  private fun exportTo(src: File, out: File, format: Format): File {
    require(src.exists()) { "Sticker nicht gefunden." }
    when (format) {
      Format.STICKER -> src.copyTo(out, overwrite = true)
      Format.IMAGE -> {
        val bmp = BitmapFactory.decodeFile(src.absolutePath)
          ?: throw IllegalStateException("Sticker konnte nicht gelesen werden.")
        try {
          check(out.outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }) {
            "PNG konnte nicht gespeichert werden."
          }
        } finally {
          bmp.recycle()
        }
      }
      Format.GIF -> out.writeBytes(toGif(src.readBytes()))
      Format.SOUND_VIDEO -> error("Tondatei erforderlich.")
    }
    return out
  }

  fun toGif(webp: ByteArray): ByteArray {
    val decoded = WebpAnimMuxer.decodeAnimatedWebpFrames(webp)
    val frames: List<Pair<Bitmap, Int>> = if (decoded.isNotEmpty()) {
      decoded.map { it.bitmap to it.durationMs }
    } else {
      val single = BitmapFactory.decodeByteArray(webp, 0, webp.size)
        ?: throw IllegalStateException("Sticker konnte nicht gelesen werden.")
      listOf(single to 1000)
    }
    try {
      val w = frames[0].first.width
      val h = frames[0].first.height
      // Recycle each bitmap right after reading it so pixels and bitmaps are not both held.
      val pixels = frames.map { (bmp, _) ->
        IntArray(w * h).also {
          bmp.getPixels(it, 0, w, 0, 0, w, h)
          bmp.recycle()
        }
      }
      return GifEncoder.encode(w, h, pixels, frames.map { it.second })
    } finally {
      frames.forEach { (bmp, _) -> if (!bmp.isRecycled) bmp.recycle() }
    }
  }

  /** Opens [files] in [target] ("whatsapp", "telegram") or the system chooser. */
  fun share(context: Context, files: List<File>, format: Format, target: String?): Intent =
    shareFiles(context, files, format.mime, target, "Sticker teilen")

  /** ACTION_SEND (one file) or ACTION_SEND_MULTIPLE, sent to [target] if installed, else the chooser. */
  fun shareFiles(context: Context, files: List<File>, mime: String, target: String?, title: String): Intent {
    val uris = ArrayList(files.map { FileProvider.getUriForFile(context, authority(context), it) })
    val send = if (uris.size == 1) {
      Intent(Intent.ACTION_SEND).putExtra(Intent.EXTRA_STREAM, uris[0])
    } else {
      Intent(Intent.ACTION_SEND_MULTIPLE).putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
    }
    send.type = mime
    // ClipData carries the read grant for every file, also through the chooser
    // (EXTRA_STREAM alone is not enough for SEND_MULTIPLE on newer Android).
    send.clipData = clipDataOf(uris)
    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    val pkg = TARGET_PACKAGES[target]?.firstOrNull { isInstalled(context, it) }
    return if (pkg != null) {
      send.setPackage(pkg).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    } else {
      Intent.createChooser(send, title).apply {
        clipData = send.clipData
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
      }
    }
  }

  fun clipDataOf(uris: List<Uri>): ClipData? {
    if (uris.isEmpty()) return null
    val clip = ClipData.newRawUri(null, uris[0])
    uris.drop(1).forEach { clip.addItem(ClipData.Item(it)) }
    return clip
  }

  /** Private cache folder per export, so one share cannot invalidate another chooser's files. */
  fun freshShareDir(context: Context): File {
    val dir = File(File(context.cacheDir, "share"), UUID.randomUUID().toString())
    check(dir.mkdirs()) { "Ordner zum Teilen konnte nicht angelegt werden." }
    return dir
  }

  /** Copies [file] into Pictures/Instant-Sticker and returns its gallery URI. */
  fun saveToGallery(context: Context, file: File, format: Format): Uri {
    val video = format == Format.SOUND_VIDEO
    val values = ContentValues().apply {
      put(MediaStore.Images.Media.DISPLAY_NAME, file.name)
      put(MediaStore.Images.Media.MIME_TYPE, format.mime)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        val directory = if (video) Environment.DIRECTORY_MOVIES else Environment.DIRECTORY_PICTURES
        put(MediaStore.Images.Media.RELATIVE_PATH, "$directory/Instant-Sticker")
        put(MediaStore.Images.Media.IS_PENDING, 1)
      }
    }
    val resolver = context.contentResolver
    val collection = if (video) {
      MediaStore.Video.Media.EXTERNAL_CONTENT_URI
    } else {
      MediaStore.Images.Media.EXTERNAL_CONTENT_URI
    }
    val uri = resolver.insert(collection, values)
      ?: throw IllegalStateException("Galerie nicht erreichbar.")
    try {
      resolver.openOutputStream(uri)?.use { out -> file.inputStream().use { it.copyTo(out) } }
        ?: throw IllegalStateException("Galerie nicht erreichbar.")
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        val published = resolver.update(
          uri,
          ContentValues().apply {
            put(MediaStore.Images.Media.IS_PENDING, 0)
          },
          null,
          null
        )
        check(published == 1) { "Galerie-Datei konnte nicht veröffentlicht werden." }
      }
    } catch (e: Exception) {
      runCatching { resolver.delete(uri, null, null) }.onFailure(e::addSuppressed)
      throw e
    }
    return uri
  }

  /**
   * "In anderes Pack": copies a sticker into [toPackId]; the original stays where it is.
   * Returns the identifier of the pack that received the copy.
   */
  fun copyToPack(
    context: Context,
    fromPackId: String,
    fileName: String,
    toPackId: String
  ): String = synchronized(StickerPackStore) {
    val packs = StickerPackStore.loadPacks(context)
    val from = packs.firstOrNull { it.identifier == fromPackId }
      ?: throw IllegalArgumentException("Pack nicht gefunden.")
    val entry = from.stickers.firstOrNull { it.fileName == fileName && !it.isPlaceholder }
      ?: throw IllegalArgumentException("Sticker nicht gefunden.")
    val to = packs.firstOrNull { it.identifier == toPackId }
      ?: throw IllegalArgumentException("Ziel-Pack nicht gefunden.")
    require(to.animated == from.animated) { "Animierte und statische Sticker passen nicht in dasselbe Pack." }
    val bytes = File(StickerPackStore.packDir(context, fromPackId), fileName).readBytes()
    val preview = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
      ?: throw IllegalStateException("Sticker konnte nicht gelesen werden.")
    try {
      val outcome = StickerPackStore.addEncodedSticker(
        context = context,
        stickerBytes = bytes,
        preview512 = preview,
        animated = from.animated,
        emojis = entry.emojis,
        text = entry.text,
        preferredPackId = toPackId,
        sourceSound = StickerPackStore.packDir(context, fromPackId).let { dir ->
          servableSoundName(context, dir, entry.soundFile).ifEmpty { null }?.let { File(dir, it) }
        },
        stageCompanion = { packId, name ->
          StickerProjectStore.copyForSticker(context, fromPackId, fileName, packId, name)
        }
      )
      outcome.pack.identifier
    } finally {
      if (!preview.isRecycled) preview.recycle()
    }
  }

  /** Keys of [TARGET_PACKAGES] whose app is installed. */
  fun installedTargets(context: Context): List<String> =
    TARGET_PACKAGES.filter { (_, pkgs) -> pkgs.any { isInstalled(context, it) } }.keys.toList()

  private fun isInstalled(context: Context, pkg: String): Boolean =
    context.packageManager.getLaunchIntentForPackage(pkg) != null
}
