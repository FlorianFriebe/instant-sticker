/** Tests long hard brightness changes and rejects small marks and smooth gradients. */
package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Test

class CropEdgeDetectorTest {
  @Test
  fun findsVerticalAndHorizontalTransitions() {
    val result = CropEdgeDetector.detect(120, 100) { x, y ->
      if ((x >= 36).xor(y >= 28)) 0xFFE0E0E0.toInt() else 0xFF202020.toInt()
    }
    assertEquals(listOf(0.3), result.x)
    assertEquals(listOf(0.28), result.y)
  }

  @Test
  fun ignoresSmallMarksAndSoftChanges() {
    val result = CropEdgeDetector.detect(120, 120) { x, y ->
      if (x in 40..49 && y in 40..49) 0xFFFFFFFF.toInt() else 0xFF000000.toInt() or (x * 0x010101)
    }
    assertEquals(emptyList<Double>(), result.x)
    assertEquals(emptyList<Double>(), result.y)
  }
}
