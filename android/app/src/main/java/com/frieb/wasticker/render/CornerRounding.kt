/** Shared rounded picture path for clipping and outlining four independent corners. */
package com.frieb.wasticker.render

import android.graphics.Path
import android.graphics.RectF

internal fun roundedPicturePath(rect: RectF, uniform: Float, radii: List<Float>?): Path = Path().apply {
  if (radii == null) {
    addRoundRect(rect, uniform, uniform, Path.Direction.CW)
  } else {
    addRoundRect(rect, FloatArray(8) { radii[it / 2] }, Path.Direction.CW)
  }
}
