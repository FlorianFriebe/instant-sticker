package com.frieb.wasticker.bridge

import android.content.Context
import android.net.Uri
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableArray
import com.frieb.wasticker.packs.PackTrash
import com.frieb.wasticker.packs.TrashEntry

/** "Mülleimer" for the bridge: the list with pictures and days left. */
object TrashCalls {
  fun list(context: Context): WritableArray = Arguments.createArray().apply {
    val now = System.currentTimeMillis()
    PackTrash.list(context).forEach { e ->
      pushMap(
        Arguments.createMap().apply {
          putString("id", e.id)
          putString("kind", if (e.kind == TrashEntry.Kind.PACK) "pack" else "sticker")
          putString("packId", e.packId)
          putString("packName", e.packName)
          putBoolean("animated", e.animated)
          putDouble("deletedAt", e.deletedAt.toDouble())
          putInt("daysLeft", e.daysLeft(now))
          putInt("stickerCount", e.stickerCount)
          putString("previewUri", PackTrash.preview(context, e)?.let { Uri.fromFile(it).toString() })
        },
      )
    }
  }
}
