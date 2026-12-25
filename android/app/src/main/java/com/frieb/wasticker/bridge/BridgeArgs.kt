package com.frieb.wasticker.bridge

import android.content.Context
import android.graphics.Color
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap
import com.frieb.wasticker.render.CornerFill
import com.frieb.wasticker.render.CurvePoint
import com.frieb.wasticker.render.FrameEdits
import com.frieb.wasticker.render.ImageLayers
import com.frieb.wasticker.render.LineShape
import com.frieb.wasticker.render.LookOp
import com.frieb.wasticker.render.MemeTextBox
import com.frieb.wasticker.render.MemeTextItem
import com.frieb.wasticker.render.MemeTextStyle
import com.frieb.wasticker.render.PaintStroke
import com.frieb.wasticker.render.StickerColors
import com.frieb.wasticker.render.StickerFonts
import com.frieb.wasticker.render.TextAnimation
import com.frieb.wasticker.render.TextShapes
import com.frieb.wasticker.render.TextStretch
import com.frieb.wasticker.render.WebpStickerEngine
import java.util.concurrent.ExecutorService

// Reading the option maps JS sends to WaStickerModule and converting plain maps back.
// Keys match src/native/bridge/nativeStyle.ts and nativeModule.ts.

internal fun ReadableMap.optString(key: String): String? =
  if (hasKey(key) && !isNull(key)) getString(key) else null

internal fun ReadableMap.optBool(key: String, fallback: Boolean): Boolean =
  if (hasKey(key) && !isNull(key)) getBoolean(key) else fallback

internal fun ReadableMap.optFloat(key: String, fallback: Float): Float =
  if (hasKey(key) && !isNull(key)) getDouble(key).toFloat() else fallback

/** Text look from the flat keys `textFont`, `textColor`, `outlineColor`, `outlinePx`, `textBold` … */
internal fun ReadableMap.memeTextStyle(): MemeTextStyle {
  val defaults = MemeTextStyle()
  return MemeTextStyle(
    font = MemeTextStyle.normalizeFont(optString("textFont")),
    color = StickerColors.parseHex(optString("textColor"), defaults.color),
    outlineColor = StickerColors.parseHex(optString("outlineColor"), defaults.outlineColor),
    outlinePx = MemeTextStyle.normalizeOutlinePx(optFloat("outlinePx", defaults.outlinePx)),
    bold = optBool("textBold", defaults.bold),
    italic = optBool("textItalic", defaults.italic),
    underline = optBool("textUnderline", defaults.underline),
    strike = optBool("textStrike", defaults.strike),
    caps = optBool("textCaps", defaults.caps),
    anim = TextAnimation.normalize(optString("textAnim")),
    shape = TextShapes.normalize(optString("textShape")),
    shapeColor = StickerColors.parseHex(optString("textShapeColor"), defaults.shapeColor)
  )
}

/**
 * One meme text: `text`, box `x`, `y`, `w`, `h`, optional `stretchW`/`stretchH`, rotation `r` (degrees)
 * and the style keys; with `image` (a uri) the layer is that picture instead of text; `clip`
 * cuts it off at the picture's edge.
 */
internal fun ReadableMap.memeTextItem(): MemeTextItem = MemeTextItem(
  text = optString("text") ?: "",
  style = memeTextStyle(),
  box = MemeTextBox(
    x = optFloat("x", 0.5f),
    y = optFloat("y", 0.5f),
    w = optFloat("w", 0.8f),
    h = optFloat("h", 0.2f)
  ),
  stretch = if (hasKey("stretchW") && !isNull("stretchW") && hasKey("stretchH") && !isNull("stretchH")) {
    TextStretch(optFloat("stretchW", 1f), optFloat("stretchH", 1f))
  } else {
    null
  },
  rotation = optFloat("r", 0f),
  imageUri = optString("image")?.takeIf { it.isNotBlank() },
  clip = optBool("clip", false),
  opacity = optFloat("opacity", 1f).coerceIn(0.1f, 1f),
  flipX = optBool("flipX", false),
  flipY = optBool("flipY", false),
  line = lineShape()
)

/** `line` of a layer (#307): a drawn line instead of text; null when missing or empty. */
internal fun ReadableMap.lineShape(): LineShape? {
  if (!hasKey("line") || isNull("line")) return null
  val m = getMap("line") ?: return null
  val pts = m.getArray("points") ?: return null
  val shape = m.optString("shape")?.takeIf { it == "rect" || it == "circle" }
  if (pts.size() < 2 && shape == null) return null
  return LineShape(
    color = StickerColors.parseHex(m.optString("color"), Color.WHITE),
    width = m.optFloat("width", 0.02f),
    points = FloatArray(pts.size()) { pts.getDouble(it).toFloat() },
    opacity = m.optFloat("opacity", 1f).coerceIn(0f, 1f),
    smooth = m.optBool("smooth", false),
    shape = shape
  )
}

/** The `memeTexts` array; texts without visible characters (and no picture) are left out. */
internal fun ReadableMap.memeTexts(): List<MemeTextItem> {
  if (!hasKey("memeTexts") || isNull("memeTexts")) return emptyList()
  val arr = getArray("memeTexts") ?: return emptyList()
  return (0 until arr.size())
    .mapNotNull { arr.getMap(it)?.memeTextItem() }
    .filter { it.text.isNotBlank() || it.imageUri != null || it.line != null }
}

/** Crop, corners and frame from `cropX` … `borderWidthPx` (preview and export use the same keys). */
internal fun ReadableMap.cropStyleSpec(): WebpStickerEngine.CropStyleSpec = WebpStickerEngine.CropStyleSpec(
  cropX = getDouble("cropX").toFloat(),
  cropY = getDouble("cropY").toFloat(),
  cropWidth = getDouble("cropWidth").toFloat(),
  cropHeight = getDouble("cropHeight").toFloat(),
  cornerRadiusRatio = getDouble("cornerRadiusRatio").toFloat(),
  borderStyle = getString("borderStyle") ?: "none",
  borderWidthPx = getInt("borderWidthPx")
)

/** Meme texts and custom border colour; missing keys keep the classic defaults. */
internal fun WebpStickerEngine.CropStyleSpec.withStyleOptions(
  context: Context,
  options: ReadableMap
): WebpStickerEngine.CropStyleSpec {
  StickerFonts.init(context)
  return copy(
    borderColor = StickerColors.parseHex(options.optString("borderColor"), borderColor),
    borderKind = options.optString("borderKind") ?: "smooth",
    borderGapPx = options.optFloat("borderGapPx", 0f).coerceIn(0f, 16f),
    texts = ImageLayers.withPictures(context, options.memeTexts()),
    cutout = options.optBool("cutout", false),
    cutoutFast = options.optString("cutoutAccuracy") == "fast",
    cutoutFullFrame = options.optString("cutoutArea") == "full",
    subjectOutline = options.optBool("subjectOutline", false),
    cutoutBackground = options.optString("cutoutBackground")
      ?.let { StickerColors.parseHex(it, Color.TRANSPARENT) }
      ?.takeIf { Color.alpha(it) > 0 },
    cutoutClip = options.optBool("cutoutClip", false),
    look = options.lookOps(),
    strokes = options.paintStrokes(),
    cornerRadii = if (options.hasKey("cornerRadii") && !options.isNull("cornerRadii")) {
      val radii = options.getArray("cornerRadii")
      if (radii?.size() == 4) List(4) { radii.getDouble(it).toFloat().coerceIn(0f, 0.5f) } else null
    } else {
      null
    },
    cornerFill = options.getMapOrNull("cornerFill")?.cornerFillOptions() ?: CornerFill.Options()
  )
}

private fun ReadableMap.getMapOrNull(key: String) = if (hasKey(key) && !isNull(key)) getMap(key) else null

/** "Ecken füllen" (#316). Old drafts: mode "edge" = Farbe "Rand", `transitionPx` = softness. */
internal fun ReadableMap.cornerFillOptions(): CornerFill.Options {
  val raw = optString("mode") ?: "off"
  val oldEdge = raw == "edge"
  return CornerFill.Options(
    mode = if (oldEdge) "color" else raw,
    softnessPx = optFloat("softnessPx", optFloat("transitionPx", 12f)).coerceIn(0f, 100f),
    depthPct = optFloat("depthPct", 0f).coerceIn(0f, 100f),
    color = StickerColors.parseHex(optString("color"), Color.WHITE),
    edgeColor = oldEdge || optBool("edgeColor", false),
    corners = optFloat("corners", 15f).toInt() and 15,
    sides = optBool("sides", false)
  )
}

/** "Look" steps from `look` (see src/look/lookMath.ts). */
internal fun ReadableMap.lookOps(): List<LookOp> {
  val arr = if (hasKey("look")) getArray("look") else null
  arr ?: return emptyList()
  return (0 until arr.size()).mapNotNull { i ->
    val m = arr.getMap(i) ?: return@mapNotNull null
    val op = m.optString("op") ?: return@mapNotNull null
    LookOp(op, m.getDouble("amount").toFloat())
  }
}

/** "Malen" lines from `strokes` (see PaintStroke in src/types.ts). */
internal fun ReadableMap.paintStrokes(): List<PaintStroke> {
  val arr = if (hasKey("strokes")) getArray("strokes") else null
  arr ?: return emptyList()
  return (0 until arr.size()).mapNotNull { i ->
    val m = arr.getMap(i) ?: return@mapNotNull null
    val pts = m.getArray("points") ?: return@mapNotNull null
    PaintStroke(
      color = StickerColors.parseHex(m.optString("color"), Color.WHITE),
      width = m.getDouble("width").toFloat(),
      points = FloatArray(pts.size()) { pts.getDouble(it).toFloat() },
      opacity = m.optFloat("opacity", 1f),
      smooth = m.optBool("smooth", false)
    )
  }
}

/** Trim range, speed, playback mode and direction ("Rückwärts") of an animated sticker. */
internal class TrimOptions(
  val startMs: Long,
  val endMs: Long,
  val speed: Float,
  val playback: String?,
  val reverse: Boolean,
  val edits: FrameEdits,
  /** "Kurven": tempo along the clip; empty = [speed] all the way. */
  val tempo: List<CurvePoint>,
)

internal fun ReadableMap.trimOptions(): TrimOptions = TrimOptions(
  startMs = if (hasKey("trimStartMs")) getDouble("trimStartMs").toLong() else 0L,
  endMs = if (hasKey("trimEndMs")) getDouble("trimEndMs").toLong() else 5000L,
  speed = if (hasKey("speedMultiplier")) getDouble("speedMultiplier").toFloat() else 1.0f,
  playback = optString("playback"),
  reverse = optBool("reverse", false),
  edits = FrameEdits(drops = optTimes("frameDrops"), holds = optTimes("frameHolds"), factors = frameFactors()),
  tempo = optCurve("tempoPoints"),
)

private fun ReadableMap.frameFactors(): Map<Long, Double> {
  if (!hasKey("frameFactors") || isNull("frameFactors")) return emptyMap()
  val entries = getArray("frameFactors") ?: return emptyMap()
  return buildMap {
    for (i in 0 until entries.size()) {
      val entry = entries.getMap(i) ?: continue
      val multiplier = entry.optFloat("factor", 1f)
      if (multiplier == 0.5f || multiplier == 1f || multiplier == 2f || multiplier == 4f) {
        put(entry.optFloat("atMs", -1f).toLong(), multiplier.toDouble())
      }
    }
  }.toSortedMap()
}

/** Points of a curve ({ ms, value, hard? }), empty when [key] is missing. */
internal fun ReadableMap.optCurve(key: String): List<CurvePoint> {
  if (!hasKey(key) || isNull(key)) return emptyList()
  val points = getArray(key) ?: return emptyList()
  return (0 until points.size()).mapNotNull { i ->
    points.getMap(i)?.let { CurvePoint(it.getDouble("ms"), it.getDouble("value"), it.optBool("hard", false)) }
  }
}

/** Frame start times (ms) of "Trimmen → Frames"; empty when missing. */
private fun ReadableMap.optTimes(key: String): Set<Long> {
  if (!hasKey(key) || isNull(key)) return emptySet()
  val arr = getArray(key) ?: return emptySet()
  return (0 until arr.size()).map { arr.getDouble(it).toLong() }.toSet()
}

internal fun ReadableArray.toStringList(): List<String> =
  (0 until size()).mapNotNull { getString(it) }

internal fun Map<String, Any>.toWritableMap(): WritableMap {
  val map = Arguments.createMap()
  for ((k, v) in this) {
    when (v) {
      is String -> map.putString(k, v)
      is Boolean -> map.putBoolean(k, v)
      is Int -> map.putInt(k, v)
      is Long -> map.putDouble(k, v.toDouble())
      is Double -> map.putDouble(k, v)
      is Float -> map.putDouble(k, v.toDouble())
      else -> map.putString(k, v.toString())
    }
  }
  return map
}

/** Runs [block] on this executor; resolves its result or rejects with [errorCode]. */
internal fun ExecutorService.runAsync(
  promise: Promise,
  errorCode: String,
  block: () -> Any?
) {
  execute {
    try {
      promise.resolve(block())
    } catch (e: Throwable) {
      // Throwable, not Exception: an OutOfMemoryError on a big video must still answer JS,
      // or its loading indicator spins forever.
      promise.reject(errorCode, e.message ?: e.toString(), e)
    }
  }
}
