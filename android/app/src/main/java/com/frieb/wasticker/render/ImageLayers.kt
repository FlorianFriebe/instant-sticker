package com.frieb.wasticker.render

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import com.frieb.wasticker.media.MediaFrames

/**
 * "Text → Sticker" with a picture: a photo from the gallery or one of the user's own
 * stickers placed on the sticker like an emoji. The picture keeps its shape inside its box.
 */
internal object ImageLayers {

  /** Longest side a placed picture is decoded at (boxes can be up to 3× the sticker). */
  const val MAX_DIM = 768

  /** Size of a [imgW]×[imgH] picture fitted into a [boxW]×[boxH] box without changing its shape. */
  fun fitSize(boxW: Float, boxH: Float, imgW: Int, imgH: Int): Pair<Float, Float> {
    if (imgW <= 0 || imgH <= 0 || boxW <= 0f || boxH <= 0f) return 0f to 0f
    val scale = minOf(boxW / imgW, boxH / imgH)
    return imgW * scale to imgH * scale
  }

  /** Decodes [uri] (first frame of an animated sticker) at most [MAX_DIM] on its longer side. */
  fun decode(context: Context, uri: String): Bitmap? {
    val full = try {
      MediaFrames.decodeOrientedBitmap(context, Uri.parse(uri))
    } catch (_: Exception) {
      null
    } ?: return null
    val longer = maxOf(full.width, full.height)
    if (longer <= MAX_DIM) return full
    val k = MAX_DIM.toFloat() / longer
    val scaled = Bitmap.createScaledBitmap(
      full,
      maxOf(1, (full.width * k).toInt()),
      maxOf(1, (full.height * k).toInt()),
      true
    )
    if (scaled !== full) full.recycle()
    return scaled
  }

  /** [texts] with the pictures of picture layers decoded (each uri once); unreadable ones are left out. */
  fun withPictures(context: Context, texts: List<MemeTextItem>): List<MemeTextItem> {
    val cache = HashMap<String, Bitmap?>()
    return texts.mapNotNull { item ->
      val uri = item.imageUri ?: return@mapNotNull item
      val bmp = cache.getOrPut(uri) { decode(context, uri) } ?: return@mapNotNull null
      item.copy(image = bmp)
    }
  }
}
