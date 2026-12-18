package com.frieb.wasticker.bridge

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** Video projects keep only the trimmed part: which range, and how the times move. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class ProjectTimesTest {
  private fun media(uri: String, duration: Long) =
    JSONObject().put("uri", uri).put("kind", "video").put("durationMs", duration)

  private fun project(start: Long, end: Long, duration: Long = 60_000, sourceUri: String = "content://v/1") =
    JSONObject()
      .put("version", 1)
      .put("original", media("content://v/1", duration))
      .put(
        "settings",
        JSONObject()
          .put(
            "picture",
            JSONObject().put("base", media(sourceUri, duration)).put("source", media(sourceUri, duration))
          )
          .put(
            "style",
            JSONObject()
              .put("trimStartMs", start)
              .put("trimEndMs", end)
              .put("frameDrops", JSONArray().put(start + 100))
              .put("frameHolds", JSONArray().put(start + 200)),
          ),
      )

  @Test
  fun rangeKeepsAMarginAroundTheTrim() {
    val range = ProjectTimes.rangeOf(project(20_000, 23_000))!!
    assertEquals(19_000, range.fromMs)
    assertEquals(24_000, range.toMs)
  }

  @Test
  fun noRangeWhenAlmostTheWholeVideoIsUsed() {
    assertNull(ProjectTimes.rangeOf(project(0, 55_000)))
  }

  @Test
  fun noRangeWhenAnotherFileIsInvolved() {
    assertNull(ProjectTimes.rangeOf(project(20_000, 23_000, sourceUri = "file:///rotated.mp4")))
  }

  @Test
  fun noRangeForPictures() {
    val p = project(20_000, 23_000)
    p.getJSONObject("original").put("kind", "static")
    assertNull(ProjectTimes.rangeOf(p))
  }

  @Test
  fun shiftedOriginalSoundKeepsFullVideo() {
    val p = project(20_000, 23_000).put(
      "sound",
      JSONObject().put("source", "original").put(
        "placement",
        JSONObject().put("linked", false).put("shiftMs", 10_000)
      )
    )
    assertNull(ProjectTimes.rangeOf(p))
  }

  @Test
  fun shiftMovesEveryTime() {
    val p = project(20_000, 23_000)
    ProjectTimes.shift(p, 18_500, 5_500)
    val style = p.getJSONObject("settings").getJSONObject("style")
    assertEquals(1_500, style.getLong("trimStartMs"))
    assertEquals(4_500, style.getLong("trimEndMs"))
    assertEquals(1_600, style.getJSONArray("frameDrops").getLong(0))
    assertEquals(1_700, style.getJSONArray("frameHolds").getLong(0))
    assertEquals(5_500, p.getJSONObject("original").getLong("durationMs"))
    assertEquals(
      5_500,
      p.getJSONObject("settings").getJSONObject("picture").getJSONObject("source").getLong("durationMs")
    )
  }
}
