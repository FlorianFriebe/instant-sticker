package com.frieb.wasticker.capture

import android.content.Context
import android.provider.MediaStore

/**
 * Apps found in the names of screenshots and screen recordings already on the phone, for the
 * "Nur bestimmte Apps" chips (before, only apps caught while Sticker-Fang ran showed up).
 */
internal object ScreenshotApps {
  private const val MAX_ROWS = 400

  fun fromGallery(context: Context): List<String> {
    val names = ArrayList<String>()
    val where =
      "${MediaStore.MediaColumns.DISPLAY_NAME} LIKE ? OR ${MediaStore.MediaColumns.DISPLAY_NAME} LIKE ?"
    val args = arrayOf("Screenshot%", "Screen%record%")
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
    return CaptureRules.appsFromNames(names)
  }
}
