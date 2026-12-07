package com.frieb.wasticker.system

/**
 * What each semantic haptic feels like (see src/motion/haptics.ts). Pure data,
 * so the mapping is unit-testable; [StickerHaptics] plays it.
 *
 * All scales stay low on purpose: the app's haptics are meant to be subtle.
 */
object HapticSpecs {

  /** Composition primitives (VibrationEffect.Composition), lightest first. */
  enum class Primitive { LOW_TICK, TICK, CLICK }

  /** Predefined effect used when the device has no composition primitives. */
  enum class Predefined { TICK, CLICK, DOUBLE_CLICK }

  data class Step(val primitive: Primitive, val scale: Float, val delayMs: Int = 0)

  /**
   * [steps] for devices with primitives, [predefined] for API 29+ without
   * them, and a short one-shot ([oneShotMs], [oneShotAmplitude] 1..255) for
   * older devices.
   */
  data class Spec(
    val steps: List<Step>,
    val predefined: Predefined,
    val oneShotMs: Long,
    val oneShotAmplitude: Int,
  )

  /** Highest scale any haptic uses; keeps everything subtle. */
  const val MAX_SCALE = 0.8f

  private val TICK = Spec(listOf(Step(Primitive.LOW_TICK, 0.5f)), Predefined.TICK, 8, 40)

  private val SPECS: Map<String, Spec> = mapOf(
    // Passing one step of a ruler, landing on a new page.
    "tick" to TICK,
    // Landing firmly on a named stop, a sheet snapping open or closed.
    "snap" to Spec(listOf(Step(Primitive.CLICK, 0.55f)), Predefined.CLICK, 14, 90),
    // A drag crossed the point where letting go commits.
    "threshold" to Spec(listOf(Step(Primitive.TICK, 0.6f)), Predefined.TICK, 10, 70),
    // A long press picked something up.
    "dragStart" to Spec(listOf(Step(Primitive.CLICK, 0.65f)), Predefined.CLICK, 16, 110),
    "toggleOn" to Spec(listOf(Step(Primitive.CLICK, 0.45f)), Predefined.CLICK, 12, 80),
    // Lighter than "on".
    "toggleOff" to Spec(listOf(Step(Primitive.TICK, 0.4f)), Predefined.TICK, 8, 50),
    // Sticker dropped into a pack: firm click and a light echo.
    "add" to Spec(
      listOf(Step(Primitive.CLICK, 0.7f), Step(Primitive.LOW_TICK, 0.5f, delayMs = 70)),
      Predefined.DOUBLE_CLICK, 18, 120,
    ),
    // A long task finished (sticker saved): two soft clicks, the second stronger.
    "success" to Spec(
      listOf(Step(Primitive.CLICK, 0.45f), Step(Primitive.CLICK, MAX_SCALE, delayMs = 90)),
      Predefined.DOUBLE_CLICK, 20, 130,
    ),
  )

  /** Spec for [kind], or null for an unknown kind (nothing plays). */
  fun of(kind: String): Spec? = SPECS[kind]

  val kinds: Set<String> get() = SPECS.keys
}
