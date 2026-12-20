/** Typed paged MediaStore query for the native Android gallery grid (no JS map serialization). */
package com.frieb.wasticker.gallery

import android.content.ContentUris
import android.content.Context
import android.os.Build
import android.provider.MediaStore

/** One photo, GIF or video entry returned directly from MediaStore. */
data class GalleryItem(
  val id: String,
  val uri: String,
  val kind: String,
  val width: Int,
  val height: Int,
  val durationMs: Long,
  val dateAddedSec: Long,
  val isFavorite: Boolean,
  val mimeType: String,
  val displayName: String,
)

/** Query parameters matching JS filter, sort order and optional date range. */
data class GalleryQuery(
  val filter: String = "all",
  val sortAsc: Boolean = false,
  val fromSec: Long = 0L,
  val toSec: Long = 0L,
  val fileNameQuery: String = "",
)

/** One paged MediaStore result for [GalleryGridView]. */
data class GalleryPage(
  val items: List<GalleryItem>,
  val hasMore: Boolean,
)

/** Reads paged MediaStore metadata directly into Kotlin [GalleryItem] instances. */
object GalleryMediaStore {
  const val PAGE_SIZE = 180

  fun queryPage(
    context: Context,
    query: GalleryQuery,
    limit: Int = PAGE_SIZE,
    offset: Int = 0,
  ): GalleryPage {
    val resolver = context.contentResolver
    val collection = MediaStore.Files.getContentUri("external")

    val cols = mutableListOf(
      MediaStore.Files.FileColumns._ID,
      MediaStore.Files.FileColumns.MEDIA_TYPE,
      MediaStore.Files.FileColumns.MIME_TYPE,
      MediaStore.Files.FileColumns.DATE_ADDED,
      MediaStore.Files.FileColumns.WIDTH,
      MediaStore.Files.FileColumns.HEIGHT,
      MediaStore.Files.FileColumns.DISPLAY_NAME,
    )
    val hasRelativePath = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
    val hasIsFavorite = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
    val hasDuration = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
    if (hasRelativePath) cols.add(MediaStore.MediaColumns.RELATIVE_PATH)
    if (hasIsFavorite) cols.add(MediaStore.MediaColumns.IS_FAVORITE)
    if (hasDuration) cols.add(MediaStore.MediaColumns.DURATION)

    val whereParts = mutableListOf<String>()
    val args = mutableListOf<String>()

    when (query.filter) {
      "animated" -> {
        whereParts.add(
          "(${MediaStore.Files.FileColumns.MEDIA_TYPE}=? OR ${MediaStore.Files.FileColumns.MIME_TYPE}=?)",
        )
        args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO.toString())
        args.add("image/gif")
      }
      "screenshots" -> {
        whereParts.add(
          "(${MediaStore.Files.FileColumns.MEDIA_TYPE}=? OR ${MediaStore.Files.FileColumns.MEDIA_TYPE}=?)",
        )
        args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE.toString())
        args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO.toString())
        if (hasRelativePath) {
          whereParts.add(
            "(${MediaStore.MediaColumns.RELATIVE_PATH} LIKE ? OR ${MediaStore.Files.FileColumns.DISPLAY_NAME} LIKE ?)",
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
          "(${MediaStore.Files.FileColumns.MEDIA_TYPE}=? OR ${MediaStore.Files.FileColumns.MEDIA_TYPE}=?)",
        )
        args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE.toString())
        args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO.toString())
        if (hasIsFavorite) {
          whereParts.add("${MediaStore.MediaColumns.IS_FAVORITE}=1")
        }
      }
      else -> {
        whereParts.add(
          "(${MediaStore.Files.FileColumns.MEDIA_TYPE}=? OR ${MediaStore.Files.FileColumns.MEDIA_TYPE}=?)",
        )
        args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE.toString())
        args.add(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO.toString())
      }
    }

    if (query.fromSec > 0L) {
      whereParts.add("${MediaStore.Files.FileColumns.DATE_ADDED}>=?")
      args.add(query.fromSec.toString())
    }
    if (query.toSec > 0L) {
      whereParts.add("${MediaStore.Files.FileColumns.DATE_ADDED}<?")
      args.add(query.toSec.toString())
    }

    if (query.fileNameQuery.isNotBlank()) {
      whereParts.add("instr(lower(${MediaStore.Files.FileColumns.DISPLAY_NAME}), lower(?)) > 0")
      args.add(query.fileNameQuery.trim())
    }

    val selection = whereParts.joinToString(" AND ")
    val sortDir = if (query.sortAsc) "ASC" else "DESC"
    val sortOrder = "${MediaStore.Files.FileColumns.DATE_ADDED} $sortDir"

    val safeLimit = limit.coerceIn(1, 240)
    val safeOffset = offset.coerceAtLeast(0)
    val items = ArrayList<GalleryItem>(safeLimit)
    var hasMore = false

    resolver.query(
      collection,
      cols.toTypedArray(),
      selection,
      args.toTypedArray(),
      sortOrder,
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
          val contentUri =
            if (isVideo) {
              ContentUris.withAppendedId(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, id)
            } else {
              ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id)
            }
          val kind =
            when {
              isVideo -> "video"
              mime.contains("gif") -> "gif"
              else -> "static"
            }

          items.add(
            GalleryItem(
              id = "${mediaType}_$id",
              uri = contentUri.toString(),
              kind = kind,
              width = w,
              height = h,
              durationMs = dur,
              dateAddedSec = dateSec,
              isFavorite = isFav,
              mimeType = mime,
              displayName = name,
            ),
          )
          count++
        } while (cursor.moveToNext())
      }
    }

    return GalleryPage(items = items, hasMore = hasMore)
  }
}
