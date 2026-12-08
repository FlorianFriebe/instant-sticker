package com.frieb.wasticker.bridge

import android.app.Activity
import android.content.ClipDescription
import android.content.Intent
import android.view.DragEvent
import android.view.View

/**
 * Split screen and tablets: an image or video dragged from another app (gallery, browser, files)
 * onto Instant-Sticker opens the editor with it, the same way as "Teilen" to the app.
 */
object MediaDropTarget {
  /** Only pictures and videos are taken. */
  fun accepts(mime: String?): Boolean = mime != null && (mime.startsWith("image/") || mime.startsWith("video/"))

  private fun firstMediaMime(desc: ClipDescription?): String? {
    if (desc == null) return null
    for (i in 0 until desc.mimeTypeCount) {
      val m = desc.getMimeType(i)
      if (accepts(m)) return m
    }
    return null
  }

  fun attach(activity: Activity) {
    activity.window.decorView.setOnDragListener(
      View.OnDragListener { _, event ->
        when (event.action) {
          DragEvent.ACTION_DRAG_STARTED -> firstMediaMime(event.clipDescription) != null
          DragEvent.ACTION_DROP -> drop(activity, event)
          else -> true
        }
      },
    )
  }

  private fun drop(
    activity: Activity,
    event: DragEvent,
  ): Boolean {
    val mime = firstMediaMime(event.clipDescription) ?: return false
    val clip = event.clipData ?: return false
    if (clip.itemCount == 0) return false
    val uri = clip.getItemAt(0).uri ?: return false
    // Keeps read access to the other app's file until the copy is made (released with the activity).
    activity.requestDragAndDropPermissions(event) ?: return false
    val intent =
      Intent(Intent.ACTION_SEND).apply {
        type = mime
        putExtra(Intent.EXTRA_STREAM, uri)
      }
    WaStickerShareHolder.handleIncomingIntent(activity, intent)
    return true
  }
}
