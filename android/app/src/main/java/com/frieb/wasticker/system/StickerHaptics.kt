package com.frieb.wasticker.system

import android.content.Context
import android.media.AudioAttributes
import android.os.Build
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

/**
 * Plays [HapticSpecs] on the vibration motor. Unlike View.performHapticFeedback
 * this does not depend on which window has focus (sheets are separate
 * windows) or on which feedback constants a manufacturer implements.
 * Runs with media usage, not touch: it plays even when Android's touch
 * vibration is off; only the app's own "Vibration" switch turns it off.
 */
class StickerHaptics(private val context: Context) {

  private val vibrator: Vibrator? by lazy {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      (context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
    } else {
      @Suppress("DEPRECATION")
      context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
    }
  }

  fun play(kind: String) {
    val spec = HapticSpecs.of(kind) ?: return
    val v = vibrator ?: return
    if (!v.hasVibrator()) return
    try {
      val effect = effectFor(v, spec)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        v.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_MEDIA))
      } else {
        @Suppress("DEPRECATION")
        v.vibrate(
          effect,
          AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
        )
      }
    } catch (_: Exception) {
      // Haptics are a nicety; never let them break an action.
    }
  }

  private fun effectFor(v: Vibrator, spec: HapticSpecs.Spec): VibrationEffect {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val ids = spec.steps.map { primitiveId(it.primitive) }.toIntArray()
      if (v.areAllPrimitivesSupported(*ids)) {
        val composition = VibrationEffect.startComposition()
        spec.steps.forEach { composition.addPrimitive(primitiveId(it.primitive), it.scale, it.delayMs) }
        return composition.compose()
      }
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      return VibrationEffect.createPredefined(
        when (spec.predefined) {
          HapticSpecs.Predefined.TICK -> VibrationEffect.EFFECT_TICK
          HapticSpecs.Predefined.CLICK -> VibrationEffect.EFFECT_CLICK
          HapticSpecs.Predefined.DOUBLE_CLICK -> VibrationEffect.EFFECT_DOUBLE_CLICK
        }
      )
    }
    val amplitude = if (v.hasAmplitudeControl()) spec.oneShotAmplitude else VibrationEffect.DEFAULT_AMPLITUDE
    return VibrationEffect.createOneShot(spec.oneShotMs, amplitude)
  }

  private fun primitiveId(p: HapticSpecs.Primitive): Int =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      when (p) {
        HapticSpecs.Primitive.LOW_TICK -> VibrationEffect.Composition.PRIMITIVE_LOW_TICK
        HapticSpecs.Primitive.TICK -> VibrationEffect.Composition.PRIMITIVE_TICK
        HapticSpecs.Primitive.CLICK -> VibrationEffect.Composition.PRIMITIVE_CLICK
      }
    } else {
      0
    }
}
