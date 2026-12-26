package com.frieb.wasticker.system

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build

/**
 * How much of the gallery the person lets the app see. Since Android 14 they can share single
 * photos only: the gallery then shows just those, and new screenshots stay invisible.
 */
enum class MediaAccess(val key: String) {
  FULL("full"),
  PARTIAL("partial"),
  NONE("none");

  companion object {
    /** What to ask Android for; on 14+ with the "only selected photos" permission in the same call. */
    fun permissions(sdk: Int = Build.VERSION.SDK_INT): Array<String> = when {
      sdk >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE -> arrayOf(
        Manifest.permission.READ_MEDIA_IMAGES,
        Manifest.permission.READ_MEDIA_VIDEO,
        Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED
      )
      sdk >= Build.VERSION_CODES.TIRAMISU -> arrayOf(
        Manifest.permission.READ_MEDIA_IMAGES,
        Manifest.permission.READ_MEDIA_VIDEO
      )
      else -> arrayOf(Manifest.permission.READ_EXTERNAL_STORAGE)
    }

    fun of(sdk: Int, granted: (String) -> Boolean): MediaAccess {
      val (selectedOnly, whole) = permissions(sdk).partition {
        it == Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED
      }
      return when {
        whole.any(granted) -> FULL
        selectedOnly.any(granted) -> PARTIAL
        else -> NONE
      }
    }

    fun of(context: Context): MediaAccess = of(Build.VERSION.SDK_INT) {
      context.checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED
    }
  }
}
