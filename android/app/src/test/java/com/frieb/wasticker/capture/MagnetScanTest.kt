package com.frieb.wasticker.capture

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MagnetScanTest {
  private fun row(id: Long, name: String = "Screenshot_$id.jpg", path: String = "dcim/") =
    MagnetScan.Row(id, name, path, "image/jpeg", isVideo = false)

  @Test
  fun takesEveryNewCaptureOldestFirst() {
    val scan = MagnetScan()
    assertEquals(listOf(1L, 2L, 3L), scan.fresh(sequenceOf(row(3), row(2), row(1))).map { it.id })
  }

  @Test
  fun aFinishedCaptureNeverComesBack() {
    val scan = MagnetScan()
    scan.finished(1)
    assertEquals(listOf(2L), scan.fresh(sequenceOf(row(2), row(1))).map { it.id })
  }

  @Test
  fun aCaptureStaysNewUntilItIsKept() {
    val scan = MagnetScan()
    assertEquals(1, scan.fresh(sequenceOf(row(1))).size)
    assertEquals(1, scan.fresh(sequenceOf(row(1))).size)
  }

  @Test
  fun aFailedCaptureIsTriedAgainButNotForever() {
    val scan = MagnetScan(maxAttempts = 3)
    assertTrue(scan.failed(1))
    assertTrue(scan.failed(1))
    assertFalse(scan.failed(1))
    assertTrue(scan.fresh(sequenceOf(row(1))).isEmpty())
  }

  @Test
  fun manyPhotosInBetweenHideNoCapture() {
    val scan = MagnetScan()
    val photos = (10L..40L).map { row(it, "IMG_$it.jpg", "dcim/camera/") }
    val rows = photos.asSequence() + sequenceOf(row(1))
    assertEquals(listOf(1L), scan.fresh(rows).map { it.id })
  }

  @Test
  fun knowsCapturesByFolderOrName() {
    assertTrue(MagnetScan.isCapture("DCIM/Screenshots/", "a.jpg"))
    assertTrue(MagnetScan.isCapture("Movies/", "Screen_Recording_1.mp4"))
    assertTrue(MagnetScan.isCapture("", "Bildschirmaufnahme.mp4"))
    assertFalse(MagnetScan.isCapture("DCIM/Camera/", "IMG_1.jpg"))
  }
}
