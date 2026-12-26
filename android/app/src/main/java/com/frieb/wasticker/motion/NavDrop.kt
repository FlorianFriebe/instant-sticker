/** Shape of the bottom nav's orange marker on its way between the two tabs: a smooth drop ("Glatter Tropfen"). */
package com.frieb.wasticker.motion

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.sin

/** Where the two tabs sit inside the dock (all dp, the dock's left edge is 0). */
data class NavDropSlots(
  val leftX: Float,
  val leftWidth: Float,
  val rightX: Float,
  val rightWidth: Float,
  val radius: Float,
)

/** One frame of the marker: two round ends with a soft waist between them (dp). */
data class NavDropShape(
  val left: Float,
  val right: Float,
  val leftRadius: Float,
  val rightRadius: Float,
  val waist: Float,
) {
  /** Centre of the left and of the right round end. */
  val from get() = left + leftRadius
  val to get() = max(right - rightRadius, from)

  /** Half the height at [t] of the way from [from] (0) to [to] (1). */
  fun halfHeight(t: Float): Float {
    val bow = sin(PI.toFloat() * t)
    return mix(leftRadius, rightRadius, smooth(0f, 1f, t)) - waist * bow * bow
  }
}

/**
 * The bottom nav's marker as one smooth drop between the two tabs. JS moves [position] (0 = left tab, 1 = right tab)
 * by tap, drag or page swipe. The front leaves first and stays round, the tail follows; on arrival the drop gives
 * way once, barely visibly.
 */
class NavDrop(private val slots: NavDropSlots) {
  var position = 0f
    private set

  /** 1 = the drop set off from the left tab, -1 = from the right one. */
  private var way = 1
  private var give = 0f
  private var giveSpeed = 0f

  /** Tab the drop arrived at last (0 or 1), until it is clearly away from it again. */
  private var landedOn: Int? = null

  /** At rest the marker is exactly the round pill behind the open tab. */
  val resting: Boolean
    get() = (position <= 0f || position >= 1f) && abs(give) < STILL

  /** Nothing moves any more: no further frames needed. */
  val settled: Boolean
    get() = resting && abs(giveSpeed) < STILL

  /** Jumps to [at] without any animation. */
  fun jumpTo(at: Float) {
    position = at.coerceIn(0f, 1f)
    landedOn = null
    give = 0f
    giveSpeed = 0f
  }

  /** One frame: the marker is now at [at], [dt] seconds after the last frame. */
  fun advance(at: Float, dt: Float) {
    val next = at.coerceIn(0f, 1f)
    if (next != position) {
      if (position <= 0f) way = 1
      if (position >= 1f) way = -1
      val side = if (next > position) 1 else 0
      val before = if (side == 1) position else 1 - position
      val now = if (side == 1) next else 1 - next
      if (landedOn != side && before < LAND_AT && now >= LAND_AT) {
        landedOn = side
        giveSpeed += GIVE_KICK
      } else if ((if (landedOn == 1) next else 1 - next) < REARM_AT) {
        landedOn = null
      }
      position = next
    }
    val steps = max(1, ceil(dt / SUBSTEP).toInt())
    val h = dt / steps
    repeat(steps) {
      giveSpeed += (-give * GIVE_STIFFNESS - giveSpeed * GIVE_DAMPING) * h
      give += giveSpeed * h
    }
  }

  /** The marker as it looks now. */
  fun shape(): NavDropShape {
    val p = if (way > 0) position else 1 - position
    val front = smooth(0f, FRONT_END, p)
    val back = smooth(BACK_START, 1f, p)
    // The left edge is the back on the way to the right and the front on the way back.
    val leftAt = if (way > 0) back else 1 - front
    val rightAt = if (way > 0) front else 1 - back
    val left = mix(slots.leftX, slots.rightX, leftAt)
    val right = mix(slots.leftX + slots.leftWidth, slots.rightX + slots.rightWidth, rightAt)
    val stretch = sin(position * PI.toFloat())
    val head = slots.radius - HEAD_LOSS * stretch + 2 * give
    val tail = slots.radius - TAIL_LOSS * stretch + 2 * give
    val shape =
      NavDropShape(
        left - 2 * give,
        right + 2 * give,
        if (way > 0) tail else head,
        if (way > 0) head else tail,
        0f,
      )
    // Close together the two ends need no waist.
    return shape.copy(waist = WAIST * stretch * ((shape.to - shape.from) / WAIST_FROM).coerceIn(0f, 1f))
  }

  companion object {
    /** The drop has arrived (same as `Motion.navDrop.landAt`). */
    const val LAND_AT = 0.985f

    /** A new arrival needs the drop to have been further away than this. */
    private const val REARM_AT = 0.6f

    /** The front is there after this part of the way, the tail sets off after that one. */
    private const val FRONT_END = 0.74f
    private const val BACK_START = 0.14f

    /** How much thinner head, tail and middle get halfway (dp). */
    private const val HEAD_LOSS = 1f
    private const val TAIL_LOSS = 6f
    private const val WAIST = 7f

    /** From this distance between the two ends on the waist is fully there (dp). */
    private const val WAIST_FROM = 110f
    private const val GIVE_KICK = 9f
    private const val GIVE_STIFFNESS = 620f
    private const val GIVE_DAMPING = 30f
    private const val STILL = 0.015f
    private const val SUBSTEP = 1 / 250f
  }
}

/** [a] at 0, [b] at 1. */
private fun mix(a: Float, b: Float, t: Float) = a + (b - a) * t

/** 0 below [from], 1 above [to], a soft S in between. */
private fun smooth(from: Float, to: Float, value: Float): Float {
  val t = ((value - from) / (to - from)).coerceIn(0f, 1f)
  return t * t * (3 - 2 * t)
}
