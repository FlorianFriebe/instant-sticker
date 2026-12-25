package com.frieb.wasticker.system

import org.junit.Assert.assertEquals
import org.junit.Test

class AppProcessTest {
  @Test
  fun nameEndsAtTheFirstZeroByte() {
    assertEquals("com.app:motiv", AppProcess.nameIn("com.app:motiv\u0000\u0000".encodeToByteArray()))
    assertEquals("com.app", AppProcess.nameIn("com.app".encodeToByteArray()))
  }
}
