package com.frieb.wasticker

import android.content.ContentProvider
import android.content.ContentValues
import android.content.UriMatcher
import android.content.res.AssetFileDescriptor
import android.database.Cursor
import android.database.MatrixCursor
import android.net.Uri
import android.os.ParcelFileDescriptor
import com.frieb.wasticker.capture.OverlayPrefs
import com.frieb.wasticker.packs.PackPublisher
import com.frieb.wasticker.packs.StickerDescription
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.StickerSoundRules
import com.frieb.wasticker.packs.WhatsAppSoundUpdate
import com.frieb.wasticker.packs.servableSoundName
import java.io.File
import java.io.FileNotFoundException

/**
 * Official WhatsApp Custom Sticker ContentProvider implementation.
 */
class StickerContentProvider : ContentProvider() {

  companion object {
    const val AUTHORITY = BuildConfig.STICKER_AUTHORITY

    private const val METADATA = "metadata"
    private const val STICKERS = "stickers"
    private const val STICKERS_ASSET = "stickers_asset"

    private const val METADATA_CODE = 1
    private const val METADATA_CODE_FOR_SINGLE_PACK = 2
    private const val STICKERS_CODE = 3
    private const val STICKERS_ASSET_CODE = 4

    // Official WhatsApp metadata cursor columns
    const val STICKER_PACK_IDENTIFIER_IN_QUERY = "sticker_pack_identifier"
    const val STICKER_PACK_NAME_IN_QUERY = "sticker_pack_name"
    const val STICKER_PACK_PUBLISHER_IN_QUERY = "sticker_pack_publisher"
    const val STICKER_PACK_ICON_IN_QUERY = "sticker_pack_icon"
    const val ANDROID_APP_DOWNLOAD_LINK_IN_QUERY = "android_play_store_link"
    const val IOS_APP_DOWNLOAD_LINK_IN_QUERY = "ios_app_download_link"
    const val PUBLISHER_EMAIL = "sticker_pack_publisher_email"
    const val PUBLISHER_WEBSITE = "sticker_pack_publisher_website"
    const val PRIVACY_POLICY_WEBSITE = "sticker_pack_privacy_policy_website"
    const val LICENSE_AGREEMENT_WEBSITE = "sticker_pack_license_agreement_website"
    const val IMAGE_DATA_VERSION = "image_data_version"
    const val AVOID_CACHE = "whatsapp_will_not_cache_stickers"
    const val ANIMATED_STICKER_PACK = "animated_sticker_pack"

    // Official WhatsApp stickers cursor columns
    const val STICKER_FILE_NAME_IN_QUERY = "sticker_file_name"
    const val STICKER_FILE_EMOJI_IN_QUERY = "sticker_emoji"
    const val STICKER_FILE_ACCESSIBILITY_TEXT_IN_QUERY = "sticker_accessibility_text"

    /** Optional sound per sticker (WhatsApp 2.26.48.10+; older versions ignore it). Empty = none. */
    const val STICKER_SOUND_FILE_NAME_IN_QUERY = "sticker_sound_file_name"
  }

  private val uriMatcher = UriMatcher(UriMatcher.NO_MATCH)

  override fun onCreate(): Boolean {
    uriMatcher.addURI(AUTHORITY, METADATA, METADATA_CODE)
    uriMatcher.addURI(AUTHORITY, "$METADATA/*", METADATA_CODE_FOR_SINGLE_PACK)
    uriMatcher.addURI(AUTHORITY, "$STICKERS/*", STICKERS_CODE)
    uriMatcher.addURI(AUTHORITY, "$STICKERS_ASSET/*/*", STICKERS_ASSET_CODE)
    return true
  }

  override fun query(
    uri: Uri,
    projection: Array<out String>?,
    selection: String?,
    selectionArgs: Array<out String>?,
    sortOrder: String?
  ): Cursor {
    val ctx = context ?: throw IllegalStateException("Context unavailable")
    return when (uriMatcher.match(uri)) {
      METADATA_CODE -> {
        val packs = StickerPackStore.loadPacks(ctx)
        buildPackListCursor(uri, packs)
      }
      METADATA_CODE_FOR_SINGLE_PACK -> {
        val id = uri.lastPathSegment ?: ""
        val pack = StickerPackStore.getPackById(ctx, id)
        buildPackListCursor(uri, listOfNotNull(pack))
      }
      STICKERS_CODE -> {
        val id = uri.lastPathSegment ?: ""
        val pack = StickerPackStore.getPackById(ctx, id)
        buildStickersCursor(uri, pack)
      }
      else -> throw IllegalArgumentException("Unbekannte URI: $uri")
    }
  }

  private fun buildPackListCursor(
    uri: Uri,
    packs: List<StickerPackStore.PackRecord>
  ): Cursor {
    val columns = arrayOf(
      STICKER_PACK_IDENTIFIER_IN_QUERY,
      STICKER_PACK_NAME_IN_QUERY,
      STICKER_PACK_PUBLISHER_IN_QUERY,
      STICKER_PACK_ICON_IN_QUERY,
      ANDROID_APP_DOWNLOAD_LINK_IN_QUERY,
      IOS_APP_DOWNLOAD_LINK_IN_QUERY,
      PUBLISHER_EMAIL,
      PUBLISHER_WEBSITE,
      PRIVACY_POLICY_WEBSITE,
      LICENSE_AGREEMENT_WEBSITE,
      IMAGE_DATA_VERSION,
      AVOID_CACHE,
      ANIMATED_STICKER_PACK
    )
    val cursor = MatrixCursor(columns)
    // "Dein Name" from the settings replaces each pack's stored publisher.
    val savedPublisher = context?.let { OverlayPrefs.getAppValue(it, PackPublisher.KEY) }
    for (p in packs) {
      cursor.addRow(
        arrayOf<Any>(
          p.identifier,
          p.name,
          PackPublisher.resolve(savedPublisher, p.publisher),
          p.trayImageFile,
          "",
          "",
          "",
          "",
          "",
          "",
          p.imageDataVersion.toString(),
          1,
          if (p.animated) 1 else 0
        )
      )
    }
    context?.contentResolver?.let { cursor.setNotificationUri(it, uri) }
    return cursor
  }

  private fun buildStickersCursor(
    uri: Uri,
    pack: StickerPackStore.PackRecord?
  ): Cursor {
    val columns = arrayOf(
      STICKER_FILE_NAME_IN_QUERY,
      STICKER_FILE_EMOJI_IN_QUERY,
      STICKER_FILE_ACCESSIBILITY_TEXT_IN_QUERY,
      STICKER_SOUND_FILE_NAME_IN_QUERY
    )
    val cursor = MatrixCursor(columns)
    if (pack != null) {
      val dir = context?.let { StickerPackStore.packDir(it, pack.identifier) }
      val caller = callingPackage
      val version = if (caller == StickerSoundRules.BUSINESS_PACKAGE) {
        context?.let { WhatsAppSoundUpdate.installedVersion(it, StickerSoundRules.BUSINESS_PACKAGE) }
      } else {
        null
      }
      val soundsAllowed = StickerSoundRules.soundsAllowedFor(caller, version) && !pack.soundsMuted
      for (s in pack.stickers) {
        cursor.addRow(
          arrayOf<Any>(
            s.fileName,
            s.emojis.joinToString(","),
            if (s.isPlaceholder) "" else StickerDescription.forWhatsApp(s.text, s.emojis, pack.animated),
            if (soundsAllowed) dir?.let { servableSoundName(context, it, s.soundFile) } ?: "" else ""
          )
        )
      }
    }
    context?.contentResolver?.let { cursor.setNotificationUri(it, uri) }
    return cursor
  }

  override fun openAssetFile(uri: Uri, mode: String): AssetFileDescriptor? {
    val ctx = context ?: return null
    if (uriMatcher.match(uri) != STICKERS_ASSET_CODE) {
      throw IllegalArgumentException("Ungültige Asset-URI: $uri")
    }
    val segments = uri.pathSegments
    if (segments.size < 3) {
      throw FileNotFoundException("Ungültige Segmente für $uri")
    }
    val packId = segments[segments.size - 2]
    val fileName = segments[segments.size - 1]
    // Guard against path traversal
    if (packId.contains("..") || fileName.contains("..") || fileName.contains("/")) {
      throw SecurityException("Ungültiger Dateiname.")
    }
    val file = File(StickerPackStore.packDir(ctx, packId), fileName)
    if (!file.exists()) {
      throw FileNotFoundException("Sticker-Datei nicht gefunden: ${file.name}")
    }
    val pfd = ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY)
    return AssetFileDescriptor(pfd, 0, file.length())
  }

  override fun getType(uri: Uri): String {
    return when (uriMatcher.match(uri)) {
      METADATA_CODE -> "vnd.android.cursor.dir/vnd.$AUTHORITY.$METADATA"
      METADATA_CODE_FOR_SINGLE_PACK -> "vnd.android.cursor.item/vnd.$AUTHORITY.$METADATA"
      STICKERS_CODE -> "vnd.android.cursor.dir/vnd.$AUTHORITY.$STICKERS"
      STICKERS_ASSET_CODE -> {
        val last = uri.lastPathSegment?.lowercase() ?: ""
        StickerSoundRules.mimeType(last) ?: if (last.endsWith(".png")) "image/png" else "image/webp"
      }
      else -> throw IllegalArgumentException("Unbekannte URI: $uri")
    }
  }

  override fun insert(uri: Uri, values: ContentValues?): Uri =
    throw UnsupportedOperationException("Not supported")

  override fun delete(uri: Uri, selection: String?, selectionArgs: Array<out String>?): Int =
    throw UnsupportedOperationException("Not supported")

  override fun update(
    uri: Uri,
    values: ContentValues?,
    selection: String?,
    selectionArgs: Array<out String>?
  ): Int = throw UnsupportedOperationException("Not supported")
}
