package com.frieb.wasticker.packs

import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import com.frieb.wasticker.StickerContentProvider

/** Asks WhatsApp (and WhatsApp Business) whether a pack is already added. */
object WhatsAppWhitelistCheck {
  private const val CONSUMER_WA = "com.whatsapp"
  private const val BUSINESS_WA = "com.whatsapp.w4b"
  private const val PROVIDER_SUFFIX = ".provider.sticker_whitelist_check"

  fun isWhitelisted(context: Context, packIdentifier: String): Boolean {
    return isWhitelistedInApp(context, packIdentifier, CONSUMER_WA) ||
      isWhitelistedInApp(context, packIdentifier, BUSINESS_WA)
  }

  private fun isWhitelistedInApp(
    context: Context,
    packIdentifier: String,
    waPackage: String
  ): Boolean {
    return try {
      val pm = context.packageManager
      val authority = waPackage + PROVIDER_SUFFIX
      val providerInfo = pm.resolveContentProvider(authority, PackageManager.GET_META_DATA)
        ?: return false
      val uri = Uri.Builder()
        .scheme("content")
        .authority(providerInfo.authority)
        .appendPath("is_whitelisted")
        .appendQueryParameter("authority", StickerContentProvider.AUTHORITY)
        .appendQueryParameter("identifier", packIdentifier)
        .build()
      context.contentResolver.query(uri, null, null, null, null)?.use { cursor ->
        if (cursor.moveToFirst()) {
          val idx = cursor.getColumnIndex("result")
          if (idx >= 0) return cursor.getInt(idx) == 1
        }
      }
      false
    } catch (_: Exception) {
      false
    }
  }
}
