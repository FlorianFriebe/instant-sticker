package com.frieb.wasticker.system

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class HapticSpecsTest {

  /** Must match HapticKind in src/motion/haptics.ts. */
  private val jsKinds = setOf("tick", "snap", "threshold", "dragStart", "toggleOn", "toggleOff", "add", "success")

  @Test
  fun everyJsKindHasASpec() {
    assertEquals(jsKinds, HapticSpecs.kinds)
    jsKinds.forEach { assertNotNull(it, HapticSpecs.of(it)) }
  }

  @Test
  fun unknownKindPlaysNothing() {
    assertNull(HapticSpecs.of("select"))
  }

  @Test
  fun allHapticsStaySubtle() {
    jsKinds.forEach { kind ->
      val spec = HapticSpecs.of(kind)!!
      assertTrue(kind, spec.steps.isNotEmpty())
      spec.steps.forEach { assertTrue(kind, it.scale > 0f && it.scale <= HapticSpecs.MAX_SCALE) }
      assertTrue(kind, spec.oneShotMs in 1..25)
      assertTrue(kind, spec.oneShotAmplitude in 1..140)
    }
  }

  @Test
  fun toggleOffIsLighterThanOn() {
    val on = HapticSpecs.of("toggleOn")!!.steps.first()
    val off = HapticSpecs.of("toggleOff")!!.steps.first()
    assertTrue(off.primitive.ordinal < on.primitive.ordinal || off.scale < on.scale)
  }
}
