package com.frieb.wasticker

import android.content.Context
import android.graphics.Typeface
import com.facebook.react.common.assets.ReactFontManager

/**
 * Typefaces for meme text, loaded once from assets/fonts (the same files React Native
 * uses for the live preview). Falls back to the system bold font before [init].
 */
object StickerFonts {
  private val files = mapOf(
    MemeTextStyle.FONT_MEME to "fonts/Oswald-SemiBold.ttf",
    MemeTextStyle.FONT_CLEAN to "fonts/Inter-SemiBold.ttf",
    MemeTextStyle.FONT_SERIF to "fonts/Lora-SemiBold.ttf",
    MemeTextStyle.FONT_HAND to "fonts/Kalam-Bold.ttf"
  )
  private val allStyles = intArrayOf(Typeface.NORMAL, Typeface.BOLD, Typeface.ITALIC, Typeface.BOLD_ITALIC)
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
    return Typeface.create(base, typefaceStyle(style.bold, style.italic))
  }

  /**
   * Registers every meme font with React Native for all four styles, built like [typeface].
   * Without this, RN looks for "<Family>_bold.ttf" / "_italic.ttf" when the preview sets
   * fontWeight or fontStyle, finds nothing and falls back to the system font, so the editor
   * would show Roboto while the export draws the chosen font.
   */
  fun registerWithReactNative(context: Context) {
    init(context)
    val fontManager = ReactFontManager.getInstance()
    for ((key, path) in files) {
      val base = loaded[key] ?: continue
      val family = familyName(path)
      for (style in allStyles) {
        fontManager.setTypeface(family, style, Typeface.create(base, style))
      }
    }
  }

  /** Android typeface style for the bold/italic switches. */
  fun typefaceStyle(bold: Boolean, italic: Boolean): Int = when {
    bold && italic -> Typeface.BOLD_ITALIC
    bold -> Typeface.BOLD
    italic -> Typeface.ITALIC
    else -> Typeface.NORMAL
  }

  /** RN fontFamily name of an asset font: the file name without folder and extension. */
  fun familyName(assetPath: String): String = assetPath.substringAfterLast('/').substringBeforeLast('.')
}
