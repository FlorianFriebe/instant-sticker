package com.frieb.wasticker.media

import android.content.ClipboardManager
import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import java.io.File
import java.io.FileOutputStream

/** Sources for a new sticker besides the gallery: an empty canvas ("Nur Text") and the clipboard. */
internal object NewStickerSources {

  /** Side of the empty canvas: the sticker size, so 1:1 needs no scaling. */
  const val CANVAS_SIZE = 512

  /** Shown when the copied image may no longer be read. */
  const val EXPIRED_MESSAGE = "Das kopierte Bild ist nicht mehr freigegeben. Bitte noch einmal kopieren."

  /** Fully transparent 512×512 PNG for a text-only sticker. */
  fun textCanvas(context: Context): File {
    val dir = File(context.cacheDir, "canvas").apply { mkdirs() }
    val out = File(dir, "text_canvas.png")
    if (!out.exists()) {
      val empty = Bitmap.createBitmap(CANVAS_SIZE, CANVAS_SIZE, Bitmap.Config.ARGB_8888)
      FileOutputStream(out).use { empty.compress(Bitmap.CompressFormat.PNG, 100, it) }
      empty.recycle()
    }
    return out
  }

  /** True for MIME types the editor can open (images, GIFs, videos). */
  fun isEditableMime(mime: String?): Boolean {
    val m = mime?.lowercase() ?: return false
    return m.startsWith("image/") || m.startsWith("video/")
  }

  /**
   * The image, GIF or video in the clipboard, copied into the cache (the grant of the
   * copying app ends soon), or null when the clipboard holds none.
   */
  fun clipboardMedia(context: Context): File? {
    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager ?: return null
    val clip = clipboard.primaryClip ?: return null
    val resolver = context.contentResolver
    for (i in 0 until clip.itemCount) {
      val uri: Uri = clip.getItemAt(i).uri ?: continue
      val mime = resolver.getType(uri) ?: clip.description.let { d ->
        (0 until d.mimeTypeCount).map { d.getMimeType(it) }.firstOrNull { isEditableMime(it) }
      }
      if (!isEditableMime(mime)) continue
      val ext = when {
        mime!!.contains("gif") -> "gif"
        mime.contains("png") -> "png"
        mime.contains("webp") -> "webp"
        mime.startsWith("video/") -> "mp4"
        else -> "jpg"
      }
      val dir = File(context.cacheDir, "clipboard").apply { mkdirs() }
      dir.listFiles()?.forEach { it.delete() }
      val out = File(dir, "clip_${System.currentTimeMillis()}.$ext")
      val copied = try {
        resolver.openInputStream(uri)?.use { input ->
          FileOutputStream(out).use { input.copyTo(it) }
        }
      } catch (e: SecurityException) {
        // The copying app's grant ended (copied long ago, or that app was closed).
        throw IllegalStateException(EXPIRED_MESSAGE, e)
      }
      if (copied != null && out.length() > 0) return out
    }
    return null
  }
}
