package com.frieb.wasticker.capture

import com.frieb.wasticker.render.LookOp
import com.frieb.wasticker.render.StickerColors
import org.json.JSONObject

/**
 * The look of an "Express-Magnet" sticker: "Mein Stil" (app value [KEY], saved by
 * src/components/EditorScreen/myStyle/myStyle.ts) with only its switched-on parts, else the
 * fixed rounding Express-Magnet always had. Text parts do not apply (a screenshot has no text).
 */
internal data class ExpressStyle(
  val cornerRadiusRatio: Float,
  val borderWidthPx: Int,
  val borderColor: Int,
  val look: List<LookOp>,
  val borderKind: String = "smooth",
  val borderGapPx: Float = 0f,
  val cornerRadii: List<Float>? = null
) {
  /** Frame style name the renderer reads ("none" or "custom"). */
  val borderStyle: String get() = if (borderWidthPx > 0) "custom" else "none"

  companion object {
    const val KEY = "myStyle"

    /** Express-Magnet's own look when there is no "Mein Stil". */
    val DEFAULT = ExpressStyle(0.105f, 0, 0xFFFFFFFF.toInt(), emptyList())

    /** Parts that are on when a saved style does not say (same as DEFAULT_STYLE_PARTS in myStyle.ts). */
    private val DEFAULT_PARTS = mapOf(
      "corner" to true,
      "border" to true,
      "borderColor" to true,
      "borderKind" to false,
      "borderGap" to false,
      "look" to false
    )

    /** The look from the saved "Mein Stil" JSON; [DEFAULT] when there is none or it is broken. */
    fun parse(raw: String?): ExpressStyle {
      if (raw.isNullOrBlank()) return DEFAULT
      return try {
        val o = JSONObject(raw)
        val parts = o.optJSONObject("parts")
        fun on(part: String) = parts?.optBoolean(part, DEFAULT_PARTS.getValue(part)) ?: DEFAULT_PARTS.getValue(part)
        val corner = if (on("corner") && o.has("cornerRadiusRatio")) {
          o.getDouble("cornerRadiusRatio").toFloat().coerceIn(0f, 0.5f)
        } else {
          DEFAULT.cornerRadiusRatio
        }
        val border = if (on("border")) o.optInt("borderWidthPx", 0).coerceIn(0, 24) else 0
        val color = if (on("borderColor")) {
          StickerColors.parseHex(o.optString("borderColor", ""), DEFAULT.borderColor)
        } else {
          DEFAULT.borderColor
        }
        val ops = o.optJSONArray("lookOps")
        val look = if (on("look") && ops != null) {
          (0 until ops.length()).mapNotNull { i ->
            val op = ops.optJSONObject(i) ?: return@mapNotNull null
            val name = op.optString("op", "")
            if (name.isEmpty()) null else LookOp(name, op.optDouble("amount", 0.0).toFloat())
          }
        } else {
          emptyList()
        }
        val kind = if (on("borderKind")) o.optString("borderKind", "smooth") else "smooth"
        val gap = if (on("borderGap")) o.optDouble("borderGapPx", 0.0).toFloat().coerceIn(0f, 16f) else 0f
        val radii = o.optJSONArray("cornerRadii")
        val corners = if (on("corner") && radii?.length() == 4) {
          List(4) { radii.optDouble(it, corner.toDouble()).toFloat().coerceIn(0f, 0.5f) }
        } else {
          null
        }
        ExpressStyle(corner, border, color, look, kind, gap, corners)
      } catch (_: Exception) {
        DEFAULT
      }
    }
  }
}
