/** Covers the full-resolution scan independently of Android bitmap decoding. */
package com.frieb.wasticker.media

import com.frieb.wasticker.media.RegionFinder.Box
import org.junit.Assert.assertEquals
import org.junit.Test

class EdgeRefineTest {
  private val full = Box(0, 0, 240, 240)
  private val content = Box(12, 14, 228, 230)

  @Test
  fun refinesEachCoarseEdgeInEitherDirection() {
    val coarse = Box(8, 17, 231, 227)
    val result = EdgeRefine.refine(240, 240, coarse) { x, y ->
      if (content.contains(x, y)) 0xFF167CAC.toInt() else 0xFFF4F4F4.toInt()
    }
    assertEquals(content, result)
  }

  @Test
  fun detectsASinglePixelBorderAtTheSourceEdge() {
    val square = Box(1, 1, 239, 239)
    assertEquals(
      square,
      EdgeRefine.refine(240, 240, full) { x, y ->
        if (square.contains(x, y)) 0xFF167CAC.toInt() else 0xFFF4F4F4.toInt()
      }
    )
  }

  @Test
  fun leavesAnUnframedPictureAndGradientsAlone() {
    val patterned = EdgeRefine.refine(240, 240, full) { x, y ->
      if ((x + y) % 2 == 0) 0xFF167CAC.toInt() else 0xFFF4F4F4.toInt()
    }
    val gradient = EdgeRefine.refine(240, 240, full) { x, _ ->
      val brightness = 255 - x
      0xFF000000.toInt() or (brightness * 0x010101)
    }
    assertEquals(full, patterned)
    assertEquals(full, gradient)
  }
}
