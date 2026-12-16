package com.frieb.wasticker.render

import android.content.Context
import android.graphics.Typeface

/**
 * Typefaces for meme text, loaded once from assets/fonts (the same files React Native
 * uses for the live preview). Falls back to the system bold font before [init].
 */
object StickerFonts {
  private val files = mapOf(
    MemeTextStyle.FONT_MEME to "fonts/Oswald-SemiBold.ttf",
    MemeTextStyle.FONT_CLEAN to "fonts/Inter-SemiBold.ttf",
    MemeTextStyle.FONT_SERIF to "fonts/Lora-SemiBold.ttf",
    MemeTextStyle.FONT_HAND to "fonts/Kalam-Bold.ttf",
    MemeTextStyle.FONT_ROUND to "fonts/Nunito-ExtraBold.ttf"
  )

  @Volatile private var loaded: Map<String, Typeface> = emptyMap()

  @Synchronized
  fun init(context: Context) {
    if (loaded.isNotEmpty()) return
    val assets = context.applicationContext.assets
    loaded = files.mapNotNull { (key, path) ->
      try {
        key to Typeface.createFromAsset(assets, path)
      } catch (_: Exception) {
        null
      }
    }.toMap()
  }

  /** Typeface for [style]; bold/italic are synthesised by Android when the file has no such face. */
  fun typeface(style: MemeTextStyle): Typeface {
    val base = loaded[style.font] ?: Typeface.DEFAULT_BOLD
    val flags = when {
      style.bold && style.italic -> Typeface.BOLD_ITALIC
      style.bold -> Typeface.BOLD
      style.italic -> Typeface.ITALIC
      else -> Typeface.NORMAL
    }
    return Typeface.create(base, flags)
  }
}
