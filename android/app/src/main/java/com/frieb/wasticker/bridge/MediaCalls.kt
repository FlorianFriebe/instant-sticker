package com.frieb.wasticker.bridge

import android.content.ContentUris
import android.content.Context
import android.net.Uri
import android.provider.MediaStore
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import com.frieb.wasticker.capture.CaptureRules
import com.frieb.wasticker.capture.OverlayPrefs
import com.frieb.wasticker.media.MediaInspector
import java.io.File

/** Reading media for JS: the newest gallery item and the Sticker-Magnet inbox. */
internal object MediaCalls {

  /** Newest image or video in the gallery, or null (also on any error). */
  fun latestGalleryMedia(context: Context): WritableMap? {
    return try {
      val resolver = context.contentResolver
      val collection = MediaStore.Files.getContentUri("external")
      val projection = arrayOf(
        MediaStore.Files.FileColumns._ID,
        MediaStore.Files.FileColumns.MEDIA_TYPE,
        MediaStore.Files.FileColumns.MIME_TYPE,
        MediaStore.Files.FileColumns.DATE_ADDED
      )
      val selection =
        "${MediaStore.Files.FileColumns.MEDIA_TYPE}=? OR ${MediaStore.Files.FileColumns.MEDIA_TYPE}=?"
      val selectionArgs = arrayOf(
        MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE.toString(),
        MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO.toString()
      )
      val sortOrder = "${MediaStore.Files.FileColumns.DATE_ADDED} DESC"

      var latestUri: Uri? = null
      var latestMime: String? = null

      resolver.query(collection, projection, selection, selectionArgs, sortOrder)?.use { cursor ->
        if (cursor.moveToFirst()) {
          val id = cursor.getLong(0)
          val mediaType = cursor.getInt(1)
          latestMime = cursor.getString(2)
          latestUri = if (mediaType == MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO) {
            ContentUris.withAppendedId(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, id)
          } else {
            ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id)
          }
        }
      }

      val targetUri = latestUri ?: return null
      MediaInspector.inspect(context, targetUri, mimeOverride = latestMime).toWritableMap()
    } catch (_: Exception) {
      null
    }
  }

  /** Captured items that still exist, newest first; deleted or unreadable ones are skipped. */
  fun capturedInbox(context: Context): WritableArray {
    val list = OverlayPrefs.getInbox(context)
    val arr = Arguments.createArray()
    for (item in list) {
      try {
        val uri = Uri.parse(item.uriString)
        if (uri.scheme == "file" && uri.path != null && !File(uri.path!!).exists()) {
          continue
        }
        if (uri.scheme == "content") {
          val exists = context.contentResolver.query(uri, arrayOf(MediaStore.MediaColumns._ID), null, null, null)?.use {
            it.moveToFirst()
          } ?: false
          if (!exists) continue
        }
        val info = MediaInspector.inspect(context, uri, mimeOverride = item.mimeType)
        val media = if (item.fromMagnet) CaptureRules.mediaForEditor(context, info) else info
        arr.pushMap(media.toWritableMap())
      } catch (_: Exception) {
        // Skip deleted or unreadable items cleanly
      }
    }
    return arr
  }
}
