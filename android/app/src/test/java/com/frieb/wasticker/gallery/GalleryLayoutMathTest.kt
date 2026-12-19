package com.frieb.wasticker.gallery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Calendar

class GalleryLayoutMathTest {
  @Test
  fun cornerRadiusIsCrisperAtHigherDensity() {
    assertEquals(3f, GalleryLayoutMath.cornerRadiusDp(6), 0.001f)
    assertEquals(3f, GalleryLayoutMath.cornerRadiusDp(5), 0.001f)
    assertEquals(4f, GalleryLayoutMath.cornerRadiusDp(4), 0.001f)
    assertEquals(6f, GalleryLayoutMath.cornerRadiusDp(3), 0.001f)
    assertEquals(6f, GalleryLayoutMath.cornerRadiusDp(2), 0.001f)
  }

  @Test
  fun tileSizeAndBucketScaleCleanly() {
    val sixCol = GalleryLayoutMath.tileSizePx(1080, 6, 12, 9)
    assertTrue(sixCol in 160..180)
    assertEquals(224, GalleryLayoutMath.thumbBucketPx(sixCol))
    assertEquals(160, GalleryLayoutMath.thumbBucketPx(120))
    assertEquals(320, GalleryLayoutMath.thumbBucketPx(360))
  }

  @Test
  fun formatDurationMatchesExpectedStrings() {
    assertEquals("0:01", GalleryLayoutMath.formatDuration(0L))
    assertEquals("0:01", GalleryLayoutMath.formatDuration(400L))
    assertEquals("0:12", GalleryLayoutMath.formatDuration(12_000L))
    assertEquals("1:05", GalleryLayoutMath.formatDuration(65_000L))
  }

  @Test
  fun monthLabelOmitsCurrentYearAndShowsPastYear() {
    val cal2026 = Calendar.getInstance().apply { set(2026, Calendar.DECEMBER, 15, 12, 0, 0) }
    val cal2025 = Calendar.getInstance().apply { set(2025, Calendar.MARCH, 10, 12, 0, 0) }
    assertEquals("Dez", GalleryLayoutMath.monthLabel(cal2026.timeInMillis / 1000L, 2026))
    assertEquals("Mär 2025", GalleryLayoutMath.monthLabel(cal2025.timeInMillis / 1000L, 2026))
    assertEquals("", GalleryLayoutMath.monthLabel(0L, 2026))
  }

  @Test
  fun pinchStepTargetStepsWithinBounds() {
    assertEquals(5, GalleryLayoutMath.pinchStepTarget(6, 1.30f, 2, 6))
    assertNull(GalleryLayoutMath.pinchStepTarget(2, 1.30f, 2, 6))
    assertEquals(4, GalleryLayoutMath.pinchStepTarget(3, 0.75f, 2, 6))
    assertNull(GalleryLayoutMath.pinchStepTarget(6, 0.75f, 2, 6))
    assertNull(GalleryLayoutMath.pinchStepTarget(4, 1.05f, 2, 6))
  }

  @Test
  fun dragSelectionAddsAndRemovesRangesWithoutDuplicates() {
    val ids = listOf("a", "b", "c", "d", "e")
    assertEquals(listOf("b", "c", "d"), GalleryLayoutMath.dragSelection(emptyList(), ids, 1, 3, true))
    assertEquals(listOf("a", "d", "c", "b"), GalleryLayoutMath.dragSelection(listOf("a"), ids, 3, 1, true))
    assertEquals(listOf("a", "e"), GalleryLayoutMath.dragSelection(listOf("a", "b", "c", "e"), ids, 1, 2, false))
  }

  @Test
  fun stableIdsAreConsistentAndDistinct() {
    val a = GalleryLayoutMath.stableId("1_10")
    val b = GalleryLayoutMath.stableId("1_11")
    assertEquals(a, GalleryLayoutMath.stableId("1_10"))
    assertNotEquals(a, b)
    assertTrue(a >= 0L)
  }

  @Test
  fun edgeScrollStrengthIsSignedOnlyInsideEdgeZones() {
    assertTrue(GalleryLayoutMath.edgeScrollStrength(10f, 1000f, 100f) < 0f)
    assertEquals(0f, GalleryLayoutMath.edgeScrollStrength(500f, 1000f, 100f), 0.001f)
    assertTrue(GalleryLayoutMath.edgeScrollStrength(990f, 1000f, 100f) > 0f)
  }
}
