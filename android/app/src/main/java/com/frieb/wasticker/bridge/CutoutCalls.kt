/** Work behind the "Freistellen" bridge methods: finding subjects and building the cut-out from the strokes. */
package com.frieb.wasticker.bridge

import android.content.Context
import android.net.Uri
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap
import com.frieb.wasticker.media.CutoutGeometry
import com.frieb.wasticker.media.CutoutRefiner
import com.frieb.wasticker.media.CutoutSource
import com.frieb.wasticker.media.FoundSubject
import com.frieb.wasticker.media.SubjectCutout
import java.io.File

object CutoutCalls {
  /**
   * With `accuracy` (one frame of a video, or a quick search inside `crop`) one PNG of everything found;
   * without it a photo: every subject on its own and the finished cut-out (`smooth` = "Glätte").
   */
  fun segmentSubject(context: Context, uriString: String, options: ReadableMap?): WritableMap {
    val uri = Uri.parse(uriString)
    val accuracy = options?.optString("accuracy")
    val res = if (accuracy == null) {
      SubjectCutout.create(context, uri, options?.optInt("smooth") ?: 0)
    } else {
      val crop = options.optMap("crop")?.let { box(it) }
      SubjectCutout.createFrame(
        context,
        uri,
        crop?.let { floatArrayOf(it.x, it.y, it.width, it.height) },
        accuracy == "fast"
      )
    }
    return Arguments.createMap().apply {
      putString("cutoutUri", Uri.fromFile(res.file).toString())
      putInt("width", res.width)
      putInt("height", res.height)
      res.bounds?.let {
        putDouble("subjectX", it.x.toDouble())
        putDouble("subjectY", it.y.toDouble())
        putDouble("subjectWidth", it.width.toDouble())
        putDouble("subjectHeight", it.height.toDouble())
      }
      putArray(
        "subjects",
        Arguments.createArray().apply { res.subjects.forEach { pushMap(subject(it)) } }
      )
    }
  }

  private fun subject(s: FoundSubject): WritableMap = Arguments.createMap().apply {
    putString("cutoutUri", Uri.fromFile(s.file).toString())
    putDouble("x", s.box.x.toDouble())
    putDouble("y", s.box.y.toDouble())
    putDouble("width", s.box.width.toDouble())
    putDouble("height", s.box.height.toDouble())
    putArray(
      "contour",
      Arguments.createArray().apply { s.contour.forEach { pushDouble(it.toDouble()) } }
    )
  }

  /** The chosen subjects (`layers`) plus all `strokes`, edge smoothed; a new PNG each time. */
  fun refineCutout(context: Context, options: ReadableMap): WritableMap {
    val source = Uri.parse(options.getString("sourceUri") ?: throw IllegalArgumentException("URI fehlt"))
    val file = CutoutRefiner.refine(
      context,
      CutoutRefiner.Request(
        source = source,
        layers = options.getArray("layers").maps().map { m ->
          val path = Uri.parse(m.getString("cutoutUri")).path ?: throw IllegalArgumentException("Freistellung fehlt")
          CutoutRefiner.Layer(File(path), box(m))
        },
        strokes = options.getArray("strokes").maps().mapNotNull(::stroke),
        smooth = options.optInt("smooth") ?: 0,
        maxSide = options.optInt("maxSide") ?: CutoutSource.FULL_SIDE
      )
    )
    return Arguments.createMap().apply { putString("cutoutUri", Uri.fromFile(file).toString()) }
  }

  private fun stroke(m: ReadableMap): CutoutGeometry.BrushStroke? {
    val pts = m.getArray("points") ?: return null
    return CutoutGeometry.BrushStroke(
      erase = m.getBoolean("erase"),
      radius = m.getDouble("radius").toFloat(),
      points = FloatArray(pts.size()) { pts.getDouble(it).toFloat() },
      mode = m.optString("mode") ?: CutoutGeometry.MODE_LINE
    )
  }

  private fun box(m: ReadableMap) = CutoutGeometry.SubjectBounds(
    m.getDouble("x").toFloat(),
    m.getDouble("y").toFloat(),
    m.getDouble("width").toFloat(),
    m.getDouble("height").toFloat()
  )

  private fun ReadableArray?.maps(): List<ReadableMap> =
    if (this == null) emptyList() else (0 until size()).mapNotNull { getMap(it) }

  private fun ReadableMap.optMap(key: String): ReadableMap? = if (hasKey(key) && !isNull(key)) getMap(key) else null

  private fun ReadableMap.optInt(key: String): Int? = if (hasKey(key) && !isNull(key)) getInt(key) else null
}
