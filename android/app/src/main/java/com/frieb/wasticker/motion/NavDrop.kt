/** Shape and springs of the bottom nav's orange marker: a magnetic drop that stays in one piece ("Knackig"). */
package com.frieb.wasticker.motion

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

/** Where the two tabs sit inside the dock (all dp, the dock's left edge is 0). */
data class NavDropSlots(
  val dockWidth: Float,
  val dockHeight: Float,
  val leftX: Float,
  val leftWidth: Float,
  val rightX: Float,
  val rightWidth: Float,
  val radius: Float,
)

/**
 * The bottom nav's marker as one magnetic drop between the two tabs. JS moves [position] (0 = left tab, 1 = right tab) by tap, drag or page swipe;
 * everything else (spikes towards the target, the wave around the rim on landing) follows from that here.
 */
class NavDrop(private val slots: NavDropSlots) {
  var position = 0f
    private set
  val ripples = NavRipples()

  /** The finger rests on the other tab: the spikes already grow towards it. */
  var reaching = false

  /** 1 = the shape is described from the left tab to the right one, -1 = the other way round. */
  private var way = 1

  /** 1 = the spikes look along [way], -1 = back. */
  private var face = 1
  private var spikes = 0f
  private var spikesSpeed = 0f
  private var rim = 0f
  private var rimSpeed = 0f
  private var sinceLanding = IDLE

  /** Tab the drop hit last (0 or 1), until it is clearly away from it again. */
  private var landedOn: Int? = null

  private val total = slots.rightX + slots.rightWidth - slots.leftX

  /** How far the liquid is on its way, in the direction [way]. */
  private val progress get() = if (way > 0) position else 1 - position

  /** At rest the marker is exactly the round pill behind the open tab. */
  val resting: Boolean
    get() = (position <= 0f || position >= 1f) && abs(spikes) < STILL && abs(rim) < STILL

  /** Nothing moves any more: no further frames needed. */
  val settled: Boolean
    get() = resting && !reaching && abs(spikesSpeed) < STILL && abs(rimSpeed) < STILL && ripples.rings.isEmpty()

  /** Jumps to [at] without any animation. */
  fun jumpTo(at: Float) {
    position = at.coerceIn(0f, 1f)
    landedOn = null
    spikes = 0f
    spikesSpeed = 0f
    rim = 0f
    rimSpeed = 0f
  }

  /** One frame: the marker is now at [at], [dt] seconds after the last frame. */
  fun advance(at: Float, dt: Float) {
    val next = at.coerceIn(0f, 1f)
    val step = next - position
    if (step != 0f) {
      if (position <= 0f) way = 1
      if (position >= 1f) way = -1
      face = if (step > 0) way else -way
      val before = if (step > 0) position else 1 - position
      val now = if (step > 0) next else 1 - next
      val side = if (step > 0) 1 else 0
      if (landedOn != side && before < LAND_AT && now >= LAND_AT) {
        land(side, abs(step) / max(dt, MIN_FRAME))
      } else if ((if (landedOn == 1) next else 1 - next) < REARM_AT) {
        landedOn = null
      }
      position = next
    } else if (reaching && (position <= 0f || position >= 1f)) {
      face = if (progress < 0.5f) 1 else -1
    }
    settle(dt)
  }

  private fun land(side: Int, speed: Float) {
    landedOn = side
    val force = min(1f, speed / FULL_SPEED)
    rimSpeed += RIM_KICK * force
    sinceLanding = 0f
    val x = if (side == 1) slots.rightX + SPLASH_INSET else slots.leftX + slots.leftWidth - SPLASH_INSET
    ripples.add(x, WAVE * force)
  }

  private fun settle(dt: Float) {
    val p = progress
    val wanted = if (reaching) REACH else smooth(0f, 0.1f, p) * (1 - smooth(0.5f, 0.76f, p))
    val steps = max(1, ceil(dt / SUBSTEP).toInt())
    val h = dt / steps
    repeat(steps) {
      spikesSpeed += ((wanted - spikes) * 210f - spikesSpeed * 19f) * h
      spikes += spikesSpeed * h
      rimSpeed += (-rim * 120f - rimSpeed * 12f) * h
      rim += rimSpeed * h
    }
    sinceLanding += dt
    ripples.step(dt)
  }

  /** Left and right end of the marker without its spikes (dp). */
  fun ends(): Pair<Float, Float> {
    val (back, front) = body()
    return if (way > 0) slots.leftX + back to slots.leftX + front else fromRight(front) to fromRight(back)
  }

  private fun fromRight(u: Float) = slots.leftX + total - u

  /** Back and front end, measured from the outer edge of the tab the liquid leaves. */
  private fun body(): Pair<Float, Float> {
    val p = progress
    val source = if (way > 0) slots.leftWidth else slots.rightWidth
    val target = if (way > 0) slots.rightWidth else slots.leftWidth
    return mix(0f, total - target, smooth(0.1f, 0.97f, p)) to mix(source, total, smooth(0f, 0.72f, p))
  }

  /**
   * Outline of the marker's upper half as x, y pairs from the left end to the right one; y is the distance
   * from the dock's middle, so the lower half is the same mirrored.
   */
  fun outline(): FloatArray {
    val (back, front) = body()
    val m = sin(progress * PI.toFloat())
    val shape = Shape(back, front, slots.radius - 8f * m, slots.radius - 1.5f * m)
    return trace { x, y -> shape.distance(x, y) }
  }

  private inner class Shape(back: Float, front: Float, val tail: Float, val head: Float) {
    private val from = back + tail
    private val to = max(front - head, from)
    private val middle = slots.dockWidth / 2
    private val dockRadius = slots.dockHeight / 2

    /** Below 0 inside the liquid. */
    fun distance(x: Float, y: Float): Float {
      val u = if (way > 0) x - slots.leftX else fromRight(x)
      val outside = min(u - from, 0f) + max(u - to, 0f)
      val along = smooth(0.12f, 0.95f, (u - from) / max(to - from, 1f))
      var d = hypot(outside, y) - mix(tail, head, along)
      if (abs(rim) * RIM > 0.05f && abs(d) < 16f) d -= rimWave(u, y, outside)
      if (spikes * SPIKE > 0.1f && d > -14f && d < 26f) d = withSpikes(d, u, y)
      // Never further over the dock's edge than REACH_OVER, with a soft stop.
      val dock = hypot(max(abs(x - middle) - (middle - dockRadius), 0f), y) - dockRadius - REACH_OVER
      return -melt(-d, -dock, 5f)
    }

    /** Soft wave that runs from the front around the rim after landing. */
    private fun rimWave(u: Float, y: Float, outside: Float): Float {
      val quarter = PI.toFloat() / 2 * head
      val angle = if (outside != 0f) atan2(y, abs(outside)) else PI.toFloat() / 2
      val arc = when {
        outside * face > 0 -> angle * head
        outside != 0f -> quarter + (to - from) + quarter - angle * head
        face > 0 -> quarter + to - u
        else -> quarter + u - from
      }
      val wave = cos(PI.toFloat() * (arc - sinceLanding * 150f) / 27f)
      return rim * RIM * (0.62f + 0.38f * exp(-arc / 40f)) * (wave * wave - 0.2f)
    }

    /** Rounded magnetic spikes fanning out of the front, melted into the body. */
    private fun withSpikes(body: Float, u: Float, y: Float): Float {
      val radius = if (face > 0) head else tail
      val px = (u - if (face > 0) to else from) * face
      val size = min(1f, radius / 18f)
      var d = body
      for (spike in FAN) {
        val start = radius * 0.55f
        val end = radius - 1 + spikes * SPIKE * size * spike.length
        val t = ((px * spike.cos + y * spike.sin - start) / (end - start)).coerceIn(0f, 1f)
        val at = mix(start, end, t)
        val thick = mix(radius * 0.22f, 1.2f + 1.7f * size, t)
        d = melt(d, hypot(px - at * spike.cos, y - at * spike.sin) - thick, 7f * size + 1)
      }
      return d
    }
  }

  /** Follows the zero line of [field] on a small grid, from its left end on the middle line to the right one. */
  private fun trace(field: (Float, Float) -> Float): FloatArray {
    val (left, right) = ends()
    val points = ArrayList<Float>(512)
    var i = floor((left - MARGIN) / CELL).toInt()
    val last = ceil((right + MARGIN) / CELL).toInt()
    while (i < last && field((i + 1) * CELL, 0f) >= 0) i++
    var j = 0
    var entry = BOTTOM
    val corner = FloatArray(4)
    repeat(MAX_CELLS) {
      corner[0] = field(i * CELL, j * CELL)
      corner[1] = field((i + 1) * CELL, j * CELL)
      corner[2] = field((i + 1) * CELL, (j + 1) * CELL)
      corner[3] = field(i * CELL, (j + 1) * CELL)
      if (points.isEmpty()) addCrossing(points, i, j, BOTTOM, corner)
      val exit = (1..3).map { (entry + it) % 4 }
        .firstOrNull { (corner[it] < 0) != (corner[(it + 1) % 4] < 0) } ?: return points.toFloatArray()
      addCrossing(points, i, j, exit, corner)
      when (exit) {
        BOTTOM -> if (j == 0) return points.toFloatArray() else j--
        RIGHT -> i++
        TOP -> j++
        else -> i--
      }
      entry = (exit + 2) % 4
    }
    return points.toFloatArray()
  }

  /** Adds the point where the zero line crosses [side] of the cell; side n runs from corner n to corner n + 1. */
  private fun addCrossing(points: MutableList<Float>, i: Int, j: Int, side: Int, corner: FloatArray) {
    val a = corner[side]
    val b = corner[(side + 1) % 4]
    val t = if (a == b) 0.5f else a / (a - b)
    points += (i + mix(CORNER_X[side], CORNER_X[(side + 1) % 4], t)) * CELL
    points += (j + mix(CORNER_Y[side], CORNER_Y[(side + 1) % 4], t)) * CELL
  }

  private class Spike(angle: Float, val length: Float) {
    val cos = cos(angle)
    val sin = sin(angle)
  }

  companion object {
    /** The front has arrived: wave around the rim and through the dock (same as `Motion.navDrop.landAt`). */
    const val LAND_AT = 0.7f

    /** A new landing needs the drop to have been further away than this. */
    private const val REARM_AT = 0.6f

    /** From this speed on (tabs per second) the landing has its full force; a slow drag lands softly. */
    private const val FULL_SPEED = 1.6f
    private const val RIM_KICK = 10f
    private const val WAVE = 0.9f
    private const val SPLASH_INSET = 30f
    private const val REACH = 0.75f
    private const val SPIKE = 8f
    private const val RIM = 6.5f

    /** Spikes never get further than this over the dock's edge (dp). */
    const val REACH_OVER = 2.5f
    private const val STILL = 0.015f
    private const val IDLE = 9f
    private const val SUBSTEP = 1 / 250f
    private const val MIN_FRAME = 0.001f

    private const val CELL = 1.5f
    private const val MARGIN = 14f
    private const val MAX_CELLS = 1500
    private const val BOTTOM = 0
    private const val RIGHT = 1
    private const val TOP = 2
    private val CORNER_X = floatArrayOf(0f, 1f, 1f, 0f)
    private val CORNER_Y = floatArrayOf(0f, 0f, 1f, 1f)

    /** Direction (radians) and length of each spike; the lower ones are the mirror image. */
    private val FAN = listOf(Spike(0f, 1f), Spike(0.62f, 0.78f), Spike(1.2f, 0.3f))
  }
}
