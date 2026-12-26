package com.frieb.wasticker.packs

import android.content.Context
import android.content.Intent
import java.io.File
import java.io.OutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

/** "Pack teilen": as pack file, as all stickers into one chat, or as GIF collection (ZIP). */
object PackShare {

  enum class Mode {
    PACK_FILE,
    ALL_STICKERS,
    GIF_ZIP,
    TELEGRAM,
    ;

    companion object {
      fun from(value: String?): Mode = when (value) {
        "stickers" -> ALL_STICKERS
        "gifZip" -> GIF_ZIP
        "telegram" -> TELEGRAM
        else -> PACK_FILE
      }
    }
  }

  /** File-system friendly version of the pack name ("Montag-Mood" stays, "/" etc. become "_"). */
  fun safeFileName(name: String): String =
    name.trim().replace(Regex("[^\\p{L}\\p{N} ._-]"), "_").replace(' ', '_').take(40).ifBlank { "Sticker-Pack" }

  /** Writes [pack] as a pack file (manifest + stickers, with emojis and tray icon if [withExtras]). Blocking. */
  fun writePackFile(context: Context, pack: StickerPackStore.PackRecord, withExtras: Boolean, out: OutputStream) {
    val stickers = pack.stickers.filter { !it.isPlaceholder }
    require(stickers.isNotEmpty()) { "Das Pack hat noch keine Sticker." }
    val srcDir = StickerPackStore.packDir(context, pack.identifier)
    val tray = File(srcDir, pack.trayImageFile).takeIf { withExtras && it.exists() }
    val manifest = PackArchive.Manifest(
      name = pack.name,
      animated = pack.animated,
      stickers = stickers.map {
        PackArchive.Entry(
          it.fileName,
          if (withExtras) it.emojis else emptyList(),
          servableSoundName(context, srcDir, it.soundFile).ifEmpty { null },
          it.text.takeIf { withExtras },
        )
      },
      tray = tray?.let { "tray.png" }
    )
    PackArchive.write(out, manifest) { name ->
      if (name == "tray.png" && tray != null) tray.readBytes() else File(srcDir, name).readBytes()
    }
  }

  /** Exports the pack in [mode] and returns the intent that sends it. Blocking. */
  fun share(context: Context, packId: String, mode: Mode, withExtras: Boolean, target: String?): Intent {
    val pack = StickerPackStore.getPackById(context, packId)
      ?: throw IllegalArgumentException("Pack nicht gefunden.")
    val stickers = pack.stickers.filter { !it.isPlaceholder }
    require(stickers.isNotEmpty()) { "Das Pack hat noch keine Sticker." }
    val srcDir = StickerPackStore.packDir(context, packId)
    val dir = StickerShare.freshShareDir(context)
    val base = safeFileName(pack.name)

    return when (mode) {
      Mode.PACK_FILE -> {
        val out = File(dir, "$base.stickerpack.zip")
        out.outputStream().use { os -> writePackFile(context, pack, withExtras, os) }
        StickerShare.shareFiles(context, listOf(out), "application/zip", target, "Pack teilen")
      }
      Mode.ALL_STICKERS -> {
        val files = stickers.mapIndexed { i, s ->
          File(srcDir, s.fileName).copyTo(File(dir, "${base}_${i + 1}.webp"), overwrite = true)
        }
        StickerShare.shareFiles(context, files, "image/webp", target, "Pack teilen")
      }
      Mode.GIF_ZIP -> {
        val out = File(dir, "$base-GIFs.zip")
        ZipOutputStream(out.outputStream()).use { zip ->
          stickers.forEachIndexed { i, s ->
            zip.putNextEntry(ZipEntry("${base}_${(i + 1).toString().padStart(2, '0')}.gif"))
            zip.write(StickerShare.toGif(File(srcDir, s.fileName).readBytes()))
            zip.closeEntry()
          }
        }
        StickerShare.shareFiles(context, listOf(out), "application/zip", target, "Pack teilen")
      }
      Mode.TELEGRAM -> {
        // Telegram imports static WebP/PNG only: animated stickers go as their first frame.
        val files = stickers.mapIndexed { i, s ->
          val src = File(srcDir, s.fileName)
          if (pack.animated) {
            val out = File(dir, "${base}_${i + 1}.png")
            val frame = android.graphics.BitmapFactory.decodeFile(src.absolutePath)
              ?: throw IllegalStateException("Sticker ${i + 1} konnte nicht gelesen werden.")
            out.outputStream().use { frame.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
            frame.recycle()
            out
          } else {
            src.copyTo(File(dir, "${base}_${i + 1}.webp"), overwrite = true)
          }
        }
        TelegramImport.intent(context, files, stickers.map { it.emojis })
      }
    }
  }
}
