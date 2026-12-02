package com.frieb.wasticker

import android.graphics.Typeface
import org.junit.Assert.assertEquals
import org.junit.Test

class StickerFontsTest {
  @Test
  fun familyNameMatchesReactNativeFontFamily() {
    // Must equal MemeFonts in src/theme.ts, or the preview misses the registered faces.
    assertEquals("Oswald-SemiBold", StickerFonts.familyName("fonts/Oswald-SemiBold.ttf"))
    assertEquals("Kalam-Bold", StickerFonts.familyName("fonts/Kalam-Bold.ttf"))
  }

  @Test
  fun typefaceStyleCombinesBoldAndItalic() {
    assertEquals(Typeface.NORMAL, StickerFonts.typefaceStyle(bold = false, italic = false))
    assertEquals(Typeface.BOLD, StickerFonts.typefaceStyle(bold = true, italic = false))
    assertEquals(Typeface.ITALIC, StickerFonts.typefaceStyle(bold = false, italic = true))
    assertEquals(Typeface.BOLD_ITALIC, StickerFonts.typefaceStyle(bold = true, italic = true))
  }
}
