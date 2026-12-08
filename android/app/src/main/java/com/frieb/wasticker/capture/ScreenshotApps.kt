package com.frieb.wasticker.capture

import android.content.Context
import android.provider.MediaStore

/**
 * Apps found in the names of screenshots and screen recordings already on the phone, for the
 * "Nur bestimmte Apps" suggestions: most screenshots in the last 30 days first (all time when
 * there are none that recent).
 */
internal object ScreenshotApps {
  private const val MAX_ROWS = 400
  private const val RECENT_DAYS = 30L

  fun fromGallery(context: Context): List<String> {
    val sinceSec = System.currentTimeMillis() / 1000 - RECENT_DAYS * 24 * 60 * 60
    return CaptureRules.appsFromNames(names(context, sinceSec)).ifEmpty {
      CaptureRules.appsFromNames(names(context, 0))
    }
  }

  private fun names(context: Context, sinceSec: Long): List<String> {
    val names = ArrayList<String>()
    val where =
      "(${MediaStore.MediaColumns.DISPLAY_NAME} LIKE ? OR ${MediaStore.MediaColumns.DISPLAY_NAME} LIKE ?)" +
        " AND ${MediaStore.MediaColumns.DATE_ADDED} >= ?"
    val args = arrayOf("Screenshot%", "Screen%record%", sinceSec.toString())
    val sort = "${MediaStore.MediaColumns.DATE_ADDED} DESC"
    context.contentResolver
      .query(
        MediaStore.Files.getContentUri("external"),
        arrayOf(MediaStore.MediaColumns.DISPLAY_NAME),
        where,
        args,
        sort,
      )?.use { c ->
        while (c.moveToNext() && names.size < MAX_ROWS) {
          c.getString(0)?.let { names.add(it) }
        }
      }
    return names
  }
}
