package com.frieb.wasticker.system

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class OrientationPolicyTest {
  @Test
  fun phonesStayPortrait() {
    assertFalse(OrientationPolicy.rotatesFreely(360))
    assertFalse(OrientationPolicy.rotatesFreely(599))
  }

  @Test
  fun tabletsAndUnfoldedFoldablesRotate() {
    assertTrue(OrientationPolicy.rotatesFreely(600))
    assertTrue(OrientationPolicy.rotatesFreely(800))
  }
}
