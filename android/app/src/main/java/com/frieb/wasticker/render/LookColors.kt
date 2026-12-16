package com.frieb.wasticker.render

/** One "Look" step as sent from JS (`src/look/lookMath.ts`). */
data class LookOp(val op: String, val amount: Float)

/**
 * Colour matrices of the "Look" tab (filter presets, brightness, contrast, saturation).
 * Formulas follow the CSS filter effects spec, so the editor preview (React Native `filter`)
 * and the exported sticker match. Matrices are 4×5, row-major, offsets in 0..255 like
 * android.graphics.ColorMatrix.
 */
object LookColors {
  private val IDENTITY = floatArrayOf(
    1f, 0f, 0f, 0f, 0f,
    0f, 1f, 0f, 0f, 0f,
    0f, 0f, 1f, 0f, 0f,
    0f, 0f, 0f, 1f, 0f
  )

  fun identity(): FloatArray = IDENTITY.copyOf()

  /** Matrix of one step; unknown steps change nothing. */
  fun stepMatrix(step: LookOp): FloatArray {
    val a = step.amount
    return when (step.op) {
      "brightness" -> rgb(
        a, 0f, 0f,
        0f, a, 0f,
        0f, 0f, a
      )
      "warmth" -> {
        val warmth = a.coerceIn(-1f, 1f)
        rgb(1f + 0.25f * warmth, 0f, 0f, 0f, 1f, 0f, 0f, 0f, 1f - 0.25f * warmth)
      }
      "contrast" -> {
        val m = rgb(a, 0f, 0f, 0f, a, 0f, 0f, 0f, a)
        val offset = (0.5f - 0.5f * a) * 255f
        m[4] = offset
        m[9] = offset
        m[14] = offset
        m
      }
      "saturate" -> rgb(
        0.213f + 0.787f * a, 0.715f - 0.715f * a, 0.072f - 0.072f * a,
        0.213f - 0.213f * a, 0.715f + 0.285f * a, 0.072f - 0.072f * a,
        0.213f - 0.213f * a, 0.715f - 0.715f * a, 0.072f + 0.928f * a
      )
      "grayscale" -> {
        val k = 1f - a.coerceIn(0f, 1f)
        rgb(
          0.2126f + 0.7874f * k, 0.7152f - 0.7152f * k, 0.0722f - 0.0722f * k,
          0.2126f - 0.2126f * k, 0.7152f + 0.2848f * k, 0.0722f - 0.0722f * k,
          0.2126f - 0.2126f * k, 0.7152f - 0.7152f * k, 0.0722f + 0.9278f * k
        )
      }
      "sepia" -> {
        val k = 1f - a.coerceIn(0f, 1f)
        rgb(
          0.393f + 0.607f * k, 0.769f - 0.769f * k, 0.189f - 0.189f * k,
          0.349f - 0.349f * k, 0.686f + 0.314f * k, 0.168f - 0.168f * k,
          0.272f - 0.272f * k, 0.534f - 0.534f * k, 0.131f + 0.869f * k
        )
      }
      else -> identity()
    }
  }

  /** All steps in order (first step applied first); null when there is nothing to change. */
  fun matrix(steps: List<LookOp>): FloatArray? {
    val colors = steps.filterNot { it.op == "vignette" }
    if (colors.isEmpty()) return null
    var m = identity()
    for (step in colors) m = concat(stepMatrix(step), m)
    return m
  }

  /** [after] ∘ [before]: the colour goes through [before] first. */
  fun concat(after: FloatArray, before: FloatArray): FloatArray {
    val out = FloatArray(20)
    for (row in 0 until 4) {
      for (col in 0 until 5) {
        var v = if (col == 4) after[row * 5 + 4] else 0f
        for (k in 0 until 4) v += after[row * 5 + k] * before[k * 5 + col]
        out[row * 5 + col] = v
      }
    }
    return out
  }

  /** Applies [m] to one 0..255 colour, clamped; for tests and checks. */
  fun apply(m: FloatArray, r: Int, g: Int, b: Int): IntArray = IntArray(3) { row ->
    val v = m[row * 5] * r + m[row * 5 + 1] * g + m[row * 5 + 2] * b + m[row * 5 + 4]
    v.toInt().coerceIn(0, 255)
  }

  /** 3×3 colour part [v] (row-major r, g, b) as a 4×5 matrix that keeps alpha. */
  private fun rgb(vararg v: Float): FloatArray = floatArrayOf(
    v[0], v[1], v[2], 0f, 0f,
    v[3], v[4], v[5], 0f, 0f,
    v[6], v[7], v[8], 0f, 0f,
    0f, 0f, 0f, 1f, 0f
  )
}
