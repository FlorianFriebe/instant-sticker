package com.frieb.wasticker.capture

import com.frieb.wasticker.capture.CatchShortcuts.Outcome
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class CatchShortcutsTest {

  @Test
  fun onStartsOnlyWhenOffAndAllowed() {
    assertEquals(Outcome.START, CatchShortcuts.decide(CatchShortcuts.ACTION_ON, running = false, hasMediaAccess = true))
    assertEquals(
      Outcome.ALREADY_ON,
      CatchShortcuts.decide(CatchShortcuts.ACTION_ON, running = true, hasMediaAccess = true)
    )
    assertEquals(
      Outcome.NEEDS_PERMISSION,
      CatchShortcuts.decide(CatchShortcuts.ACTION_ON, running = false, hasMediaAccess = false)
    )
  }

  @Test
  fun offNeverToggles() {
    assertEquals(Outcome.STOP, CatchShortcuts.decide(CatchShortcuts.ACTION_OFF, running = true, hasMediaAccess = false))
    assertEquals(
      Outcome.ALREADY_OFF,
      CatchShortcuts.decide(CatchShortcuts.ACTION_OFF, running = false, hasMediaAccess = true)
    )
  }

  @Test
  fun unknownActionDoesNothing() {
    assertEquals(Outcome.IGNORE, CatchShortcuts.decide(null, running = false, hasMediaAccess = true))
    assertEquals(
      Outcome.IGNORE,
      CatchShortcuts.decide("android.intent.action.MAIN", running = true, hasMediaAccess = true)
    )
  }

  @Test
  fun toastShowsTheResultingState() {
    assertEquals("Sticker-Magnet an", CatchShortcuts.toastFor(Outcome.START))
    assertEquals("Sticker-Magnet an", CatchShortcuts.toastFor(Outcome.ALREADY_ON))
    assertEquals("Sticker-Magnet aus", CatchShortcuts.toastFor(Outcome.STOP))
    assertEquals("Sticker-Magnet aus", CatchShortcuts.toastFor(Outcome.ALREADY_OFF))
    assertNull(CatchShortcuts.toastFor(Outcome.NEEDS_PERMISSION))
    assertNull(CatchShortcuts.toastFor(Outcome.IGNORE))
  }
}
