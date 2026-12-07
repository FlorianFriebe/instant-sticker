package com.frieb.wasticker.capture

import com.frieb.wasticker.render.LookOp
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class ExpressStyleTest {

  @Test
  fun noStyleKeepsTheFixedRounding() {
    assertEquals(ExpressStyle.DEFAULT, ExpressStyle.parse(null))
    assertEquals(ExpressStyle.DEFAULT, ExpressStyle.parse("{"))
    assertEquals("none", ExpressStyle.DEFAULT.borderStyle)
  }

  @Test
  fun usesTheSwitchedOnParts() {
    val raw = """
      {"cornerRadiusRatio":0.3,"borderWidthPx":6,"borderColor":"#FF6117",
       "parts":{"corner":true,"border":true,"borderColor":true,"look":true},
       "lookOps":[{"op":"saturation","amount":0}]}
    """.trimIndent()
    val s = ExpressStyle.parse(raw)
    assertEquals(0.3f, s.cornerRadiusRatio)
    assertEquals(6, s.borderWidthPx)
    assertEquals(0xFFFF6117.toInt(), s.borderColor)
    assertEquals("custom", s.borderStyle)
    assertEquals(listOf(LookOp("saturation", 0f)), s.look)
  }

  @Test
  fun switchedOffPartsStayAsExpressHadThem() {
    val raw = """
      {"cornerRadiusRatio":0.3,"borderWidthPx":6,"borderColor":"#FF6117",
       "parts":{"corner":false,"border":false,"borderColor":true},
       "lookOps":[{"op":"saturation","amount":0}]}
    """.trimIndent()
    val s = ExpressStyle.parse(raw)
    assertEquals(ExpressStyle.DEFAULT.cornerRadiusRatio, s.cornerRadiusRatio)
    assertEquals(0, s.borderWidthPx)
    // "look" is off by default.
    assertEquals(emptyList<LookOp>(), s.look)
  }
}
