/** The quiet shock wave the bottom nav's drop sends through the dock, and the small curves both share. */
package com.frieb.wasticker.motion

import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min

/** [a] at 0, [b] at 1. */
internal fun mix(a: Float, b: Float, t: Float) = a + (b - a) * t

/** 0 below [from], 1 above [to], a soft S in between. */
internal fun smooth(from: Float, to: Float, value: Float): Float {
  val t = ((value - from) / (to - from)).coerceIn(0f, 1f)
  return t * t * (3 - 2 * t)
}

/** Smaller of two distances, melted together over the width [k]. */
internal fun melt(a: Float, b: Float, k: Float): Float {
  val h = max(k - abs(a - b), 0f) / k
  return min(a, b) - h * h * k / 4
}

/** Quiet rings that run through the dock when the drop lands. */
class NavRipples {
  class Ring(val x: Float, val strength: Float) {
    var age = 0f
    val radius get() = age * SPEED
    val alpha get() = RING_ALPHA * strength * exp(-age * 2.6f)
  }

  var rings = emptyList<Ring>()
    private set

  fun add(x: Float, strength: Float) {
    rings = rings + Ring(x, strength)
  }

  fun step(dt: Float) {
    if (rings.isEmpty()) return
    rings.forEach { it.age += dt }
    rings = rings.filter { it.age < LIFE }
  }

  /** How far the dock's edge bulges out at a point that is [dx] and [dy] away from the dock's origin and middle. */
  fun bulge(x: Float, dy: Float): Float {
    var sum = 0f
    for (ring in rings) {
      val distance = hypot(x - ring.x, dy)
      val z = (distance - ring.radius) / 24f
      sum += ring.strength * exp(-z * z) * exp(-ring.age * 2.4f) * smooth(6f, 40f, distance)
    }
    return EDGE * sum
  }

  private companion object {
    /** dp per second. */
    const val SPEED = 340f
    const val LIFE = 1.3f
    const val RING_ALPHA = 0.1f

    /** The dock's edge moves at most about this far (dp). */
    const val EDGE = 3f
  }
}
