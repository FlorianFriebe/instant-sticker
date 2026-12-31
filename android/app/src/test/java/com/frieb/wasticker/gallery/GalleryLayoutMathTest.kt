package com.frieb.wasticker.gallery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Calendar

class GalleryLayoutMathTest {
  @Test
  fun cornerRadiusMatchesUnifiedGridStandard() {
    assertEquals(6f, GalleryLayoutMath.TILE_GAP_DP, 0.001f)
    assertEquals(12f, GalleryLayoutMath.EDGE_INSET_DP, 0.001f)
    assertEquals(8f, GalleryLayoutMath.cornerRadiusDp(6), 0.001f)
    assertEquals(8f, GalleryLayoutMath.cornerRadiusDp(5), 0.001f)
    assertEquals(10f, GalleryLayoutMath.cornerRadiusDp(4), 0.001f)
    assertEquals(12f, GalleryLayoutMath.cornerRadiusDp(3), 0.001f)
    assertEquals(12f, GalleryLayoutMath.cornerRadiusDp(2), 0.001f)
  }

  @Test
  fun columnHorizontalInsetsKeepExactGapsAcrossAllColumns() {
    val gapPx = 18
    for (cols in listOf(2, 3, 4, 5, 6, 7)) {
      val insets = (0 until cols).map { GalleryLayoutMath.columnHorizontalInsets(it, cols, gapPx) }
      assertEquals(0, insets.first().first)
      assertEquals(0, insets.last().second)
      for (c in 0 until cols - 1) {
        assertEquals(gapPx, insets[c].second + insets[c + 1].first)
      }
    }
  }

  @Test
  fun tileSizeAndBucketScaleCleanly() {
    val sixCol = GalleryLayoutMath.tileSizePx(1080, 6, 36, 18)
    assertTrue(sixCol in 145..165)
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

  @Test
  fun scrolledDistanceComesFromTheFirstVisibleRow() {
    // At the top, 50 px further, and with row 3 (index 9 of 3 columns) 20 px above the padding.
    assertEquals(0, GalleryLayoutMath.scrolledPx(0, 100, 3, 200, 100))
    assertEquals(50, GalleryLayoutMath.scrolledPx(0, 50, 3, 200, 100))
    assertEquals(620, GalleryLayoutMath.scrolledPx(9, 80, 3, 200, 100))
    assertEquals(0, GalleryLayoutMath.scrolledPx(0, 130, 3, 200, 100))
  }

  @Test
  fun aShrunkenGridStaysAttachedToTheFilterRow() {
    // First row at 200, pinched to 80 % around 1000: it would sink to 360.
    assertEquals(160f, GalleryLayoutMath.shrunkTopLift(200f, 200f, 1000f, 0.8f), 0.01f)
    // Further down in the gallery the rows above fill the space.
    assertEquals(0f, GalleryLayoutMath.shrunkTopLift(-3000f, 200f, 1000f, 0.8f), 0f)
    assertEquals(0f, GalleryLayoutMath.shrunkTopLift(200f, 200f, 1000f, 1.2f), 0f)
  }
}
