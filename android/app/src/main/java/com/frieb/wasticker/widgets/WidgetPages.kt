package com.frieb.wasticker.widgets

import android.content.Context
import android.widget.RemoteViews
import com.frieb.wasticker.R

/** Mounts fixed content or rotates a set of distinct pages inside the launcher. */
internal object WidgetPages {
  fun card(context: Context, pages: List<RemoteViews>, intervalMs: Int): RemoteViews {
    val rotates = pages.size > 1
    val layout = if (rotates) R.layout.widget_pages else R.layout.widget_fixed_page
    val slot = if (rotates) R.id.widget_flipper else R.id.widget_fixed_page
    return RemoteViews(context.packageName, layout).apply {
      removeAllViews(slot)
      if (rotates) setInt(R.id.widget_flipper, "setFlipInterval", intervalMs)
      for (page in pages) addView(slot, page)
    }
  }
}
