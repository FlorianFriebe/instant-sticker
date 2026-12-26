package com.frieb.wasticker.packs.sync

import com.frieb.wasticker.packs.sync.SyncPlan.Action
import com.frieb.wasticker.packs.sync.SyncPlan.Remote
import org.junit.Assert.assertEquals
import org.junit.Test

class SyncPlanTest {
  private fun plan(
    local: Map<String, String>,
    remote: Map<String, Remote>,
    base: Map<String, String>,
    deletedHere: Set<String> = emptySet(),
  ) = SyncPlan.plan(local, remote, base, deletedHere)

  @Test
  fun newPackHereIsUploaded() {
    assertEquals(listOf(Action.Upload("a")), plan(mapOf("a" to "1"), emptyMap(), emptyMap()))
  }

  @Test
  fun newPackFromOtherDeviceIsDownloaded() {
    assertEquals(listOf(Action.Download("a")), plan(emptyMap(), mapOf("a" to Remote("1")), emptyMap()))
  }

  @Test
  fun unchangedPackDoesNothing() {
    assertEquals(emptyList<Action>(), plan(mapOf("a" to "1"), mapOf("a" to Remote("1")), mapOf("a" to "1")))
  }

  @Test
  fun samePackOnBothSidesIsRemembered() {
    assertEquals(listOf(Action.Remember("a", "1")), plan(mapOf("a" to "1"), mapOf("a" to Remote("1")), emptyMap()))
  }

  @Test
  fun changedHereIsUploaded() {
    assertEquals(listOf(Action.Upload("a")), plan(mapOf("a" to "2"), mapOf("a" to Remote("1")), mapOf("a" to "1")))
  }

  @Test
  fun changedThereIsDownloaded() {
    assertEquals(listOf(Action.Download("a")), plan(mapOf("a" to "1"), mapOf("a" to Remote("2")), mapOf("a" to "1")))
  }

  @Test
  fun changedOnBothSidesIsMerged() {
    assertEquals(listOf(Action.Merge("a")), plan(mapOf("a" to "2"), mapOf("a" to Remote("3")), mapOf("a" to "1")))
  }

  @Test
  fun deletedHereIsDeletedInDrive() {
    assertEquals(
      listOf(Action.DeleteRemote("a")),
      plan(emptyMap(), mapOf("a" to Remote("1")), mapOf("a" to "1"), setOf("a"))
    )
  }

  @Test
  fun missingHereWithoutADeletionComesBack() {
    assertEquals(listOf(Action.Download("a")), plan(emptyMap(), mapOf("a" to Remote("1")), mapOf("a" to "1")))
  }

  @Test
  fun deletedHereButChangedThereComesBack() {
    assertEquals(
      listOf(Action.Download("a")),
      plan(emptyMap(), mapOf("a" to Remote("2")), mapOf("a" to "1"), setOf("a"))
    )
  }

  @Test
  fun deletedThereIsDeletedHere() {
    assertEquals(
      listOf(Action.DeleteLocal("a")),
      plan(mapOf("a" to "1"), mapOf("a" to Remote(null)), mapOf("a" to "1"))
    )
  }

  @Test
  fun deletedThereButChangedHereStays() {
    assertEquals(listOf(Action.Upload("a")), plan(mapOf("a" to "2"), mapOf("a" to Remote(null)), mapOf("a" to "1")))
  }

  @Test
  fun goneEverywhereIsForgotten() {
    assertEquals(listOf(Action.Forget("a")), plan(emptyMap(), mapOf("a" to Remote(null)), mapOf("a" to "1")))
    assertEquals(emptyList<Action>(), plan(emptyMap(), mapOf("a" to Remote(null)), emptyMap()))
  }

  @Test
  fun driveEmptiedUploadsAgain() {
    assertEquals(listOf(Action.Upload("a")), plan(mapOf("a" to "1"), emptyMap(), mapOf("a" to "1")))
  }
}
