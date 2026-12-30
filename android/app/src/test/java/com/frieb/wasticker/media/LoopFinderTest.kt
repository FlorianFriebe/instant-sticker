package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Random
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

class LoopFinderTest {

  private val stepMs = 1000.0 / 30

  /** A grid with a light disc at [cx], [cy] (0..1), plus a little noise like a compressed video. */
  private fun disc(cx: Double, cy: Double, noise: Random?): IntArray = IntArray(256) { i ->
    val d = hypot((i % 16 + 0.5) / 16 - cx, (i / 16 + 0.5) / 16 - cy)
    val level = 90 + 140 * ((0.22 - d) * 16).coerceIn(0.0, 1.0)
    val v = (level + (noise?.nextGaussian() ?: 0.0) * 0.7).toInt().coerceIn(0, 255)
    (0xFF shl 24) or (v shl 16) or (v shl 8) or v
  }

  /** Smooth motion, back where it began at the end of the run. */
  private val circle = { t: Double -> 0.5 + 0.3 * sin(2 * PI * t) to 0.5 + 0.25 * cos(2 * PI * t) }

  /** Runs across the picture and jumps back. */
  private val cut = { t: Double -> 0.15 + 0.7 * t to 0.5 + 0.2 * sin(5 * t) }

  /** Still for most of the run, then a short small move. */
  private val pause = { t: Double -> 0.5 + 0.1 * sin(2 * PI * ((t - 0.4) / 0.4).coerceIn(0.0, 1.0)) to 0.6 }

  /**
   * A screen recording sampled 30 times a second: [leadMs] of an empty screen, then a GIF of
   * [frames] pictures at [fps].
   */
  private fun recording(
    frames: Int,
    fps: Double,
    lengthMs: Int,
    leadMs: Int = 0,
    path: (Double) -> Pair<Double, Double>
  ): List<IntArray> {
    val noise = Random(7)
    return (0 until (lengthMs / stepMs).toInt()).map { i ->
      val ms = i * stepMs - leadMs
      if (ms < 0) return@map disc(-1.0, -1.0, noise)
      val (x, y) = path(((ms / 1000 * fps + 1e-6).toInt() % frames).toDouble() / frames)
      disc(x, y, noise)
    }
  }

  private fun assertPeriod(expectedMs: Double, run: LoopFinder.Run?) {
    assertNotNull(run)
    val found = run!!.period * stepMs
    assertTrue("expected $expectedMs ms, found $found ms", abs(found - expectedMs) <= 17)
  }

  @Test
  fun findsOneRunToHalfAFrame() {
    for ((name, path) in listOf("circle" to circle, "cut" to cut, "pause" to pause)) {
      for ((frames, fps) in listOf(8 to 12.5, 23 to 15.0, 31 to 10.0, 47 to 20.0, 61 to 25.0)) {
        val run = LoopFinder.findRun(recording(frames, fps, 9_000, path = path))
        assertNotNull("$name $frames frames at $fps", run)
        assertPeriod(frames / fps * 1000, run)
      }
    }
  }

  @Test
  fun startsAfterTheGifAppears() {
    val run = LoopFinder.findRun(recording(30, 15.0, 9_000, leadMs = 700, path = cut))
    assertPeriod(2000.0, run)
    assertTrue("start ${run!!.start}", run.start in 21..22)
  }

  /** Another video or a scrolling comment list, never twice the same. */
  private fun before(count: Int): List<IntArray> {
    val random = Random(11)
    val texture = List(count + 40) { 20 + random.nextInt(200) }
    return List(count) { i ->
      IntArray(256) { c ->
        val v = texture[i / 2 + c / 16 + c % 16]
        (0xFF shl 24) or (v shl 16) or (v shl 8) or v
      }
    }
  }

  @Test
  fun findsTheGifBehindSomethingElseThatMoves() {
    for ((name, path) in listOf("circle" to circle, "cut" to cut, "pause" to pause)) {
      for (runs in listOf(1.8, 2.5, 4.0)) {
        val gif = recording(30, 15.0, (2_000 * runs).toInt(), path = path)
        val lead = gif.size
        val run = LoopFinder.findRun(before(lead) + gif)
        assertNotNull("$name $runs runs", run)
        assertPeriod(2000.0, run)
        assertTrue("$name $runs start ${run!!.start} instead of $lead", run.start in lead - 1..lead + 6)
      }
    }
  }

  @Test
  fun aVideoThatNeverRepeatsIsNoLoop() {
    assertNull(LoopFinder.findRun(before(300)))
  }

  @Test
  fun noRunWhenNothingMovesOrNothingRepeats() {
    val noise = Random(3)
    assertNull(LoopFinder.findRun(List(240) { disc(0.5, 0.5, noise) }))
    // Crosses the picture once and never comes back.
    assertNull(LoopFinder.findRun(List(240) { disc(0.1 + 0.8 * it / 240, 0.2 + 0.5 * it / 240, noise) }))
    assertNull(LoopFinder.findRun(emptyList()))
  }

  @Test
  fun gifFileWithSeveralRunsGivesTheLengthOfOne() {
    val pictures = List(5) { disc(0.2 + 0.12 * it, 0.5, null) }
    val delays = listOf(40, 40, 100, 40, 60)
    val clip = List(15) { pictures[it % 5] }
    assertEquals(280L, LoopFinder.exactRun(clip, List(15) { delays[it % 5] }))
  }

  @Test
  fun gifFileWithASingleRunStaysWhole() {
    assertNull(LoopFinder.exactRun(List(12) { disc(0.1 + 0.06 * it, 0.5, null) }, List(12) { 40 }))
    assertNull(LoopFinder.exactRun(List(12) { disc(0.5, 0.5, null) }, List(12) { 40 }))
    assertNull(LoopFinder.exactRun(emptyList(), emptyList()))
  }
}
