package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class SubjectContourTest {
  @Test
  fun goesAroundTheBiggestPart() {
    val line = SubjectContour.trace(400, 200) { x, y ->
      if (x in 100..299 && y in 50..149 || x in 350..360 && y in 10..20) 255 else 0
    }
    assertTrue(line.size >= 40 && line.size % 2 == 0)
    val xs = line.filterIndexed { i, _ -> i % 2 == 0 }
    val ys = line.filterIndexed { i, _ -> i % 2 == 1 }
    assertEquals(0.25f, xs.min(), 0.02f)
    assertEquals(0.75f, xs.max(), 0.02f)
    assertEquals(0.25f, ys.min(), 0.03f)
    assertEquals(0.75f, ys.max(), 0.03f)
  }

  @Test
  fun staysShortForBigPictures() {
    val line = SubjectContour.trace(2048, 2048) { x, y -> if ((x / 40 + y / 60) % 3 != 0) 255 else 0 }
    assertTrue("${line.size} values", line.size <= 2 * 141)
  }

  @Test
  fun isEmptyWithoutASubject() {
    assertEquals(0, SubjectContour.trace(50, 50) { _, _ -> 0 }.size)
  }

  @Test
  fun offersOnlyRealSubjectsBiggestFirst() {
    assertEquals(listOf(1, 0), SubjectParts.offered(listOf(400, 1000, 10)))
    assertEquals("one subject is not split", emptyList<Int>(), SubjectParts.offered(listOf(1000, 5)))
    assertEquals(emptyList<Int>(), SubjectParts.offered(emptyList()))
    assertEquals(SubjectParts.MAX_SUBJECTS, SubjectParts.offered(List(9) { 100 }).size)
  }
}
