package com.frieb.wasticker.media

import android.net.Uri
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.util.Base64

/** Reads real GIF files: a bar in three places, shown for 100, 50 and 200 ms. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class LoopDetectorTest {

  private val threeRuns =
    "R0lGODlhEAAQAIEAAAAAAP///wAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQECgAAACwAAAAAEAAQAAAIKwABCBxIsKDBgwgT" +
      "KkwYoGHDhQ4fKowYAGJEiw4xSmR4cWLHhSBDihyJMCAAIfkEBQUAAgAsAAAEAAoACACBAAAA////AAAAAAAACB4AAQgUGKBgwYEE" +
      "DQZACEDhQoQOGUaEqFBiRYoGAwIAIfkEBRQAAgAsBQAEAAoACACBAAAA////AAAAAAAACB4AAQgUGKBgwYEEDQZACEDhQoQOGUaE" +
      "qFBiRYoGAwIAIfkEBQoAAgAsAAAEAA8ACACBAAAA////AAAAAAAACCsAAwgUKKBgQQAIEQ4kaFBAQoULGzp8uDCAxIcAKl6kGLEh" +
      "Ro0eOQ7cmDAgACH5BAUFAAIALAAABAAKAAgAgQAAAP///wAAAAAAAAgeAAEIFBigYMGBBA0GQAhA4UKEDhlGhKhQYkWKBgMCACH5" +
      "BAUUAAIALAUABAAKAAgAgQAAAP///wAAAAAAAAgeAAEIFBigYMGBBA0GQAhA4UKEDhlGhKhQYkWKBgMCACH5BAUKAAIALAAABAAP" +
      "AAgAgQAAAP///wAAAAAAAAgrAAMIFCigYEEACBEOJGhQQEKFCxs6fLgwgMSHACpepBixIUaNHjkO3JgwIAAh+QQFBQACACwAAAQA" +
      "CgAIAIEAAAD///8AAAAAAAAIHgABCBQYoGDBgQQNBkAIQOFChA4ZRoSoUGJFigYDAgAh+QQFFAACACwFAAQACgAIAIEAAAD///8A" +
      "AAAAAAAIHgABCBQYoGDBgQQNBkAIQOFChA4ZRoSoUGJFigYDAgA7"
  private val oneRun =
    "R0lGODlhEAAQAIEAAAAAAP///wAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQECgAAACwAAAAAEAAQAAAIKwABCBxIsKDBgwgT" +
      "KkwYoGHDhQ4fKowYAGJEiw4xSmR4cWLHhSBDihyJMCAAIfkEBQUAAgAsAAAEAAoACACBAAAA////AAAAAAAACB4AAQgUGKBgwYEE" +
      "DQZACEDhQoQOGUaEqFBiRYoGAwIAIfkEBRQAAgAsBQAEAAoACACBAAAA////AAAAAAAACB4AAQgUGKBgwYEEDQZACEDhQoQOGUaE" +
      "qFBiRYoGAwIAOw=="

  private fun detect(base64: String): Pair<Long, Long>? {
    val context = RuntimeEnvironment.getApplication()
    val file = File(context.cacheDir, "loop.gif").apply { writeBytes(Base64.getDecoder().decode(base64)) }
    return LoopDetector.detect(context, Uri.fromFile(file), 0f, 0f, 1f, 1f)
  }

  @Test
  fun gifWithThreeRunsIsTrimmedToOne() {
    assertEquals(0L to 350L, detect(threeRuns))
  }

  @Test
  fun gifWithOneRunStaysWhole() {
    assertNull(detect(oneRun))
  }
}
