package com.frieb.wasticker.render

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class TextAnimationTest {

  @Test
  fun unknownMeansNone() {
    assertEquals(TextAnimation.NONE, TextAnimation.normalize("spin"))
    assertFalse(TextAnimation.isAnimated("none"))
    assertTrue(TextAnimation.isAnimated("fade"))
  }

  @Test
  fun fadeStartsInvisibleAndStaysVisible() {
    assertEquals(0f, TextAnimation.effect("fade", 0f).alpha, 0.001f)
    assertEquals(1f, TextAnimation.effect("fade", 0.9f).alpha, 0.001f)
  }

  @Test
  fun wiggleAndPulseReturnToRestAtLoopEnds() {
    assertEquals(0f, TextAnimation.effect("wiggle", 0f).rotation, 0.001f)
    assertEquals(1f, TextAnimation.effect("pulse", 0f).scale, 0.001f)
    assertTrue(TextAnimation.effect("pulse", 0.25f).scale > 1.1f)
  }

  @Test
  fun wordsAppearOneByOne() {
    val lines = listOf("EINS ZWEI", "DREI VIER")
    assertEquals(listOf("EINS", ""), TextAnimation.visibleLines(lines, 0f))
    assertEquals(listOf("EINS ZWEI", "DREI"), TextAnimation.visibleLines(lines, 0.7f))
    assertEquals(lines, TextAnimation.visibleLines(lines, 1f))
  }
}
