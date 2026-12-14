package com.frieb.wasticker.packs

import com.frieb.wasticker.packs.RestorePlan.Choice
import com.frieb.wasticker.packs.RestorePlan.Match
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class RestorePlanTest {
  private val local =
    listOf(
      RestorePlan.Pack("p1", "Montag", "fp-montag"),
      RestorePlan.Pack("p2", "Katzen", "fp-katzen"),
    )

  @Test
  fun identicalStickersAreSkippedByDefault() {
    val match = RestorePlan.match(RestorePlan.Pack("b", "Anders benannt", "fp-katzen"), local)
    assertEquals(Match.SAME, match)
    assertEquals(Choice.SKIP, RestorePlan.defaultChoice(match))
  }

  @Test
  fun sameNameOtherStickersIsAConflictKeptByDefault() {
    val incoming = RestorePlan.Pack("b", " montag ", "fp-neu")
    val match = RestorePlan.match(incoming, local)
    assertEquals(Match.CONFLICT, match)
    assertEquals(Choice.KEEP, RestorePlan.defaultChoice(match))
    assertEquals("p1", RestorePlan.replaceTarget(incoming, local)!!.id)
  }

  @Test
  fun unknownPackIsNew() {
    val incoming = RestorePlan.Pack("b", "Urlaub", "fp-urlaub")
    assertEquals(Match.NEW, RestorePlan.match(incoming, local))
    assertNull(RestorePlan.replaceTarget(incoming, local))
  }

  @Test
  fun choicesReadFromJs() {
    assertEquals(Choice.REPLACE, Choice.of("replace"))
    assertNull(Choice.of("delete"))
  }
}
