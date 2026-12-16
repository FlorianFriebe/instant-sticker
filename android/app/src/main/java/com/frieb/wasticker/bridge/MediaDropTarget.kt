package com.frieb.wasticker.bridge

import android.app.Activity
import android.content.ClipDescription
import android.content.Intent
import android.net.Uri
import android.view.DragEvent
import android.view.View

/**
 * Split screen and tablets: an image or video dragged from another app (gallery, browser, files)
 * onto Instant-Sticker opens the editor with it, the same way as "Teilen" to the app. Several
 * dragged at once go the way of a shared batch: the first opens, the rest wait under "Aufnahmen".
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
        if (event.localState === StickerDragOut.localState) return@OnDragListener false
        when (event.action) {
          DragEvent.ACTION_DRAG_STARTED -> firstMediaMime(event.clipDescription) != null
          DragEvent.ACTION_DROP -> drop(activity, event)
          else -> true
        }
      },
    )
  }

  /** The share intent a drop of [uris] stands for: one file is ACTION_SEND, several ACTION_SEND_MULTIPLE. */
  fun intentFor(
    uris: List<Uri>,
    mime: String,
  ): Intent? =
    when (uris.size) {
      0 -> null
      1 ->
        Intent(Intent.ACTION_SEND).apply {
          type = mime
          putExtra(Intent.EXTRA_STREAM, uris[0])
        }
      else ->
        Intent(Intent.ACTION_SEND_MULTIPLE).apply {
          // Each item's own type is read when it is copied; this is only the fallback.
          type = mime
          putParcelableArrayListExtra(Intent.EXTRA_STREAM, ArrayList(uris))
        }
    }

  private fun drop(
    activity: Activity,
    event: DragEvent,
  ): Boolean {
    val mime = firstMediaMime(event.clipDescription) ?: return false
    val clip = event.clipData ?: return false
    val uris = (0 until clip.itemCount).mapNotNull { clip.getItemAt(it).uri }
    val intent = intentFor(uris, mime) ?: return false
    // Keeps read access to the other app's files until the copies are made (released with the activity).
    activity.requestDragAndDropPermissions(event) ?: return false
    WaStickerShareHolder.handleIncomingIntent(activity, intent)
    return true
  }
}
