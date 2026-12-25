/** Maths of the dot matrix behind a sticker while it is being made: which dot is how big, how strong and which colour. */
package com.frieb.wasticker.motion

import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin

/** Where the dots may be, in dp: the sticker they run around, the header above and the card below. */
data class DotWaveArea(
  val width: Float,
  val height: Float,
  val stickerX: Float,
  val stickerY: Float,
  val stickerSize: Float,
  /** Lower edge of the header; the dots fade in below it. */
  val top: Float,
  /** Upper edge of the card; the filling starts here. */
  val bottom: Float,
)

/** One moment of the wave; all times in seconds. */
data class DotWaveMoment(
  /** Clock of the pulse. */
  val time: Float,
  /** Since the start: the first ring runs out from the sticker. */
  val sinceStart: Float,
  /** Since the sticker was finished: the second ring clears the dots; null while it is still being made. */
  val sinceEnd: Float?,
  /** 0..1, how far the orange has risen. */
  val level: Float,
)

fun interface DotSink {
  /** [filled] dots are orange, the others grey; [alpha] is 0..1. */
  fun dot(x: Float, y: Float, radius: Float, alpha: Float, filled: Boolean)
}

/** The wave of docs/design/soll/ablauf-laden.jpg: pulsing dots, an orange level that sways, one ring at each end. */
class DotWave(private val area: DotWaveArea) {
  /** Clear space around the sticker's centre that has no dots, as half the side of a rounded square. */
  private val core = max(0f, area.stickerSize / 2 - CORE_INSET)
  private val farthest = hypot(
    max(area.stickerX, area.width - area.stickerX),
    max(area.stickerY, area.height - area.stickerY),
  )

  /** Larger screens get a faster ring, so it always takes the same time to the edge. */
  private val ringSpeed = RING_SPEED * max(1f, farthest / RING_REACH)

  fun forEachDot(now: DotWaveMoment, sink: DotSink) {
    var y = SPACING / 2
    while (y < area.height) {
      var x = SPACING / 2
      while (x < area.width) {
        dot(x, y, now, sink)
        x += SPACING
      }
      y += SPACING
    }
  }

  private fun dot(x: Float, y: Float, now: DotWaveMoment, sink: DotSink) {
    val t = now.time
    val away = hypot(x - area.stickerX, y - area.stickerY)
    val startRing = RING_FROM + now.sinceStart * ringSpeed
    val endRing = now.sinceEnd?.let { RING_FROM + it * ringSpeed }

    val gap = hypot(max(0f, abs(x - area.stickerX) - core), max(0f, abs(y - area.stickerY) - core)) - CORE_ROUND
    var alpha = smooth(0f, 46f, x) * smooth(0f, 46f, area.width - x) *
      smooth(area.top + 2, area.top + 80, y) * smooth(-2f, 30f, gap) *
      smooth(startRing + 20, startRing - 70, away)
    if (endRing != null) alpha *= smooth(endRing - 150, endRing - 40, away)
    if (alpha < INVISIBLE) return

    val startCrest = (1 - smooth(0.3f, 0.75f, now.sinceStart)) * bell(away - startRing + 45, 42f)
    val endCrest = if (endRing == null) 0f else bell(away - endRing + 45, 48f)
    val crest = max(startCrest, endCrest)

    val swell = wave(y * 0.034f + sin(x * 0.016f + t * 0.7f) * 1.5f + t * 2.9f)
    val cross = wave(x * 0.045f - y * 0.012f - t * 1.7f)
    val own = wave(t * 3.6f + noise(x, y) * TURN)
    val size = max(min(1f, swell * 0.68f + cross * 0.2f + own * 0.18f), crest)

    val span = area.bottom - area.top
    val front = area.bottom + 42 - (span + 95) * now.level
    val edge = front + 16 * sin(x * 0.026f + t * 1.8f) + 7 * sin(x * 0.06f - t * 2.6f)
    val fill = max(smooth(-34f, 40f, y - edge), crest)

    if (fill < 0.98f) sink.dot(x, y, 0.9f + 1.2f * size, alpha * (1 - fill), false)
    if (fill > 0.02f) {
      val radius = (1.9f + 4 * size.pow(1.35f)) * (0.45f + 0.55f * fill)
      sink.dot(x, y, radius, alpha * fill * (0.62f + 0.38f * size), true)
    }
  }

  companion object {
    /** The clock starts here, so the first frame already shows a full wave. */
    const val CLOCK_START = 1f

    /** Seconds until the second ring has cleared every dot. */
    const val CLEAR_SECONDS = 0.75f

    private const val SPACING = 13f
    private const val CORE_INSET = 60f
    private const val CORE_ROUND = 42f
    private const val RING_FROM = 70f
    private const val RING_SPEED = 1000f
    private const val RING_REACH = 480f
    private const val INVISIBLE = 0.02f
    private const val TURN = 6.283f

    /** Smooth step from 0 at [from] to 1 at [to]; also works downwards. */
    private fun smooth(from: Float, to: Float, value: Float): Float {
      val v = ((value - from) / (to - from)).coerceIn(0f, 1f)
      return v * v * (3 - 2 * v)
    }

    private fun wave(angle: Float) = 0.5f + 0.5f * sin(angle)

    private fun bell(distance: Float, width: Float) = exp(-(distance / width).pow(2))

    /** A fixed random share per dot, so neighbours pulse out of step. */
    private fun noise(x: Float, y: Float): Float {
      val v = sin(x * 12.9898f + y * 78.233f) * 43758.547f
      return v - floor(v)
    }

    /** Moves the shown level towards the real one, quickly but without steps. */
    fun follow(shown: Float, target: Float, seconds: Float): Float =
      shown + (target - shown) * (1 - exp(-seconds * 9))
  }
}
