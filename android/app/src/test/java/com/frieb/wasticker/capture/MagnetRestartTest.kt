package com.frieb.wasticker.capture

import android.content.Intent
import com.frieb.wasticker.capture.MagnetRestart.Outcome
import org.junit.Assert.assertEquals
import org.junit.Test

class MagnetRestartTest {
  private fun decide(
    action: String?,
    wanted: Boolean = true,
    running: Boolean = false,
    access: Boolean = true
  ) = MagnetRestart.decide(action, wanted, running, access)

  @Test
  fun comesBackAfterRestartAndUpdate() {
    assertEquals(Outcome.START, decide(Intent.ACTION_BOOT_COMPLETED))
    assertEquals(Outcome.START, decide(Intent.ACTION_MY_PACKAGE_REPLACED))
  }

  @Test
  fun staysOffWhenItWasSwitchedOff() {
    assertEquals(Outcome.NOTHING, decide(Intent.ACTION_BOOT_COMPLETED, wanted = false))
  }

  @Test
  fun startsNothingTwice() {
    assertEquals(Outcome.NOTHING, decide(Intent.ACTION_BOOT_COMPLETED, running = true))
  }

  @Test
  fun saysSoWithoutPhotoAccess() {
    assertEquals(Outcome.NEEDS_PERMISSION, decide(Intent.ACTION_BOOT_COMPLETED, access = false))
  }

  @Test
  fun ignoresOtherCalls() {
    assertEquals(Outcome.NOTHING, decide(null))
    assertEquals(Outcome.NOTHING, decide(Intent.ACTION_MAIN))
  }
}
