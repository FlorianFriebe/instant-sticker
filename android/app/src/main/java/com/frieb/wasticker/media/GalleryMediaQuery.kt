package com.frieb.wasticker.media

import android.content.ContentUris
import android.content.Context
import android.os.Build
import android.provider.MediaStore
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import com.frieb.wasticker.R

/**
 * Paged MediaStore query behind the in-app gallery (filters: all,
 * screenshots, animated, favorites). Returns `{ items, hasMore }` for JS.
 */
object GalleryMediaQuery {

  fun queryPage(
    context: Context,
    filter: String,
    sortAsc: Boolean,
    limit: Int,
    offset: Int,
    fromSec: Long = 0L,
    toSec: Long = 0L,
    fileNameQuery: String = ""
  ): WritableMap {
    val resolver = context.contentResolver
    val collection = MediaStore.Files.getContentUri("external")

    val cols = mutableListOf(
      MediaStore.Files.FileColumns._ID,
      MediaStore.Files.FileColumns.MEDIA_TYPE,
      MediaStore.Files.FileColumns.MIME_TYPE,
      MediaStore.Files.FileColumns.DATE_ADDED,
      MediaStore.Files.FileColumns.WIDTH,
      MediaStore.Files.FileColumns.HEIGHT,
      MediaStore.Files.FileColumns.DISPLAY_NAME
    )
    val hasRelativePath = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
    val hasIsFavorite = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
    val hasDuration = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
    if (hasRelativePath) cols.add(MediaStore.MediaColumns.RELATIVE_PATH)
    if (hasIsFavorite) cols.add(MediaStore.MediaColumns.IS_FAVORITE)
    if (hasDuration) cols.add(MediaStore.MediaColumns.DURATION)

    val whereParts = mutableListOf<String>()
    val args = mutableListOf<String>()

    when (filter) {
      "animated" -> {
        whereParts.add(
          "(${MediaStore.Files.FileColumns.MEDIA_TYPE}=? OR ${MediaStore.Files.FileColumns.MIME_TYPE}=?)"
        )
        args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO.toString())
        args.add("image/gif")
      }
      "screenshots" -> {
        whereParts.add(
          "(${MediaStore.Files.FileColumns.MEDIA_TYPE}=? OR ${MediaStore.Files.FileColumns.MEDIA_TYPE}=?)"
        )
        args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE.toString())
        args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO.toString())
        if (hasRelativePath) {
          whereParts.add(
            "(${MediaStore.MediaColumns.RELATIVE_PATH} LIKE ? OR ${MediaStore.Files.FileColumns.DISPLAY_NAME} LIKE ?)"
          )
          args.add("%Screenshot%")
          args.add("Screenshot%")
        } else {
          whereParts.add("${MediaStore.Files.FileColumns.DISPLAY_NAME} LIKE ?")
          args.add("Screenshot%")
        }
      }
      "favorites" -> {
        whereParts.add(
          "(${MediaStore.Files.FileColumns.MEDIA_TYPE}=? OR ${MediaStore.Files.FileColumns.MEDIA_TYPE}=?)"
        )
        args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE.toString())
        args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO.toString())
        if (hasIsFavorite) {
          whereParts.add("${MediaStore.MediaColumns.IS_FAVORITE}=1")
        }
      }
      else -> {
        whereParts.add(
          "(${MediaStore.Files.FileColumns.MEDIA_TYPE}=? OR ${MediaStore.Files.FileColumns.MEDIA_TYPE}=?)"
        )
        args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE.toString())
        args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO.toString())
      }
    }

    // "Zeitraum": added at or after fromSec and before toSec (seconds; 0 = open end).
    if (fromSec > 0L) {
      whereParts.add("${MediaStore.Files.FileColumns.DATE_ADDED}>=?")
      args.add(fromSec.toString())
    }
    if (toSec > 0L) {
      whereParts.add("${MediaStore.Files.FileColumns.DATE_ADDED}<?")
      args.add(toSec.toString())
    }

    if (fileNameQuery.isNotBlank()) {
      whereParts.add("instr(lower(${MediaStore.Files.FileColumns.DISPLAY_NAME}), lower(?)) > 0")
      args.add(fileNameQuery.trim().take(128))
    }

    val selection = whereParts.joinToString(" AND ")
    val sortDir = if (sortAsc) "ASC" else "DESC"
    val sortOrder = "${MediaStore.Files.FileColumns.DATE_ADDED} $sortDir"

    val items = Arguments.createArray()
    var hasMore = false
    val safeLimit = limit.coerceIn(1, 120)
    val safeOffset = offset.coerceAtLeast(0)

    resolver.query(
      collection,
      cols.toTypedArray(),
      selection,
      args.toTypedArray(),
      sortOrder
    )?.use { cursor ->
      val idIdx = cursor.getColumnIndex(MediaStore.Files.FileColumns._ID)
      val typeIdx = cursor.getColumnIndex(MediaStore.Files.FileColumns.MEDIA_TYPE)
      val mimeIdx = cursor.getColumnIndex(MediaStore.Files.FileColumns.MIME_TYPE)
      val dateIdx = cursor.getColumnIndex(MediaStore.Files.FileColumns.DATE_ADDED)
      val wIdx = cursor.getColumnIndex(MediaStore.Files.FileColumns.WIDTH)
      val hIdx = cursor.getColumnIndex(MediaStore.Files.FileColumns.HEIGHT)
      val nameIdx = cursor.getColumnIndex(MediaStore.Files.FileColumns.DISPLAY_NAME)
      val favIdx = if (hasIsFavorite) cursor.getColumnIndex(MediaStore.MediaColumns.IS_FAVORITE) else -1
      val durIdx = if (hasDuration) cursor.getColumnIndex(MediaStore.MediaColumns.DURATION) else -1

      if (cursor.moveToPosition(safeOffset)) {
        var count = 0
        do {
          if (count >= safeLimit) {
            hasMore = true
            break
          }
          val id = cursor.getLong(idIdx)
          val mediaType = cursor.getInt(typeIdx)
          val mime = (cursor.getString(mimeIdx) ?: "").lowercase()
          val dateSec = cursor.getLong(dateIdx)
          val w = cursor.getInt(wIdx).coerceAtLeast(0)
          val h = cursor.getInt(hIdx).coerceAtLeast(0)
          val name = cursor.getString(nameIdx) ?: "media"
          val isFav = if (favIdx >= 0) cursor.getInt(favIdx) == 1 else false
          val dur = if (durIdx >= 0) cursor.getLong(durIdx) else 0L

          val isVideo = mediaType == MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO
          val contentUri = if (isVideo) {
            ContentUris.withAppendedId(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, id)
          } else {
            ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id)
          }
          val kind = when {
            isVideo -> "video"
            mime.contains("gif") -> "gif"
            else -> "static"
          }

          items.pushMap(
            Arguments.createMap().apply {
              putString("id", "${mediaType}_$id")
              putString("uri", contentUri.toString())
              putString("kind", kind)
              putInt("width", w)
              putInt("height", h)
              putDouble("durationMs", dur.toDouble())
              putDouble("dateAddedSec", dateSec.toDouble())
              putBoolean("isFavorite", isFav)
              putString("mimeType", mime)
              putString("displayName", name)
            }
          )
          count++
        } while (cursor.moveToNext())
      }
    }

    val result = Arguments.createMap().apply {
      putArray("items", items)
      putBoolean("hasMore", hasMore)
    }
    return result
  }
}
