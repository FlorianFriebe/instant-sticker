package com.frieb.wasticker.bridge

import android.content.Context
import android.net.Uri
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import com.frieb.wasticker.packs.IncomingPack
import com.frieb.wasticker.packs.StickerDuplicates
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.StickerStillCache
import com.frieb.wasticker.packs.WhatsAppWhitelistCheck
import com.frieb.wasticker.packs.servableSoundName
import java.io.File

/** Pack list in the shape JS expects (`StickerPackInfo[]`) and the received-pack summary. */
internal object PackCalls {

  fun serializePacks(context: Context, packs: List<StickerPackStore.PackRecord>): WritableArray =
    Arguments.createArray().apply {
      for (p in packs) {
        val dir = StickerPackStore.packDir(context, p.identifier)
        val stArr = Arguments.createArray()
        for (s in p.stickers) {
          val emArr = Arguments.createArray()
          s.emojis.forEach { emArr.pushString(it) }
          val file = File(dir, s.fileName)
          val still = if (p.animated && !s.isPlaceholder) {
            StickerStillCache.ensureStill(context, p.identifier, file)
          } else {
            null
          }
          val stMap = Arguments.createMap().apply {
            putString("fileName", s.fileName)
            putString("fileUri", Uri.fromFile(file).toString())
            if (still != null) putString("stillUri", Uri.fromFile(still).toString())
            putArray("emojis", emArr)
            putBoolean("isPlaceholder", s.isPlaceholder)
            putBoolean("hasSound", !s.isPlaceholder && servableSoundName(context, dir, s.soundFile).isNotEmpty())
            putInt("sizeBytes", s.sizeBytes.toInt())
            putDouble("createdAt", s.createdAt.toDouble())
          }
          stArr.pushMap(stMap)
        }
        val liveWhitelisted = WhatsAppWhitelistCheck.isWhitelisted(context, p.identifier)
        val packMap = Arguments.createMap().apply {
          putString("identifier", p.identifier)
          putString("name", p.name)
          putBoolean("animated", p.animated)
          putString("imageDataVersion", p.imageDataVersion.toString())
          putBoolean("addedToWhatsApp", liveWhitelisted)
          putInt("realStickerCount", p.stickers.count { !it.isPlaceholder })
          putInt("totalStickerCount", p.stickers.size)
          val tray = File(dir, p.trayImageFile)
          if (tray.exists()) putString("trayUri", Uri.fromFile(tray).toString())
          putArray("stickers", stArr)
        }
        pushMap(packMap)
      }
    }

  /** All packs, freshly loaded. */
  fun allPacks(context: Context): WritableArray = serializePacks(context, StickerPackStore.loadPacks(context))

  fun findDuplicateStickers(context: Context): WritableArray {
    val files = buildMap {
      for (pack in StickerPackStore.loadPacks(context)) {
        val directory = StickerPackStore.packDir(context, pack.identifier)
        for (sticker in pack.stickers) {
          if (!sticker.isPlaceholder) put("${pack.identifier}/${sticker.fileName}", File(directory, sticker.fileName))
        }
      }
    }
    return Arguments.createArray().apply {
      for (group in StickerDuplicates.find(files)) {
        pushArray(Arguments.createArray().apply { group.forEach(::pushString) })
      }
    }
  }

  /** The staged received pack, `{ error }` if the last file was invalid, or null. */
  fun incomingPack(): WritableMap? {
    val staged = IncomingPack.staged
    val error = IncomingPack.lastError
    return when {
      staged != null -> Arguments.createMap().apply {
        putString("name", staged.manifest.name)
        putBoolean("animated", staged.manifest.animated)
        putInt("stickerCount", staged.manifest.stickers.size)
        putDouble("totalBytes", staged.totalBytes.toDouble())
        putArray(
          "previewUris",
          Arguments.createArray().apply {
            staged.manifest.stickers.forEach { pushString(Uri.fromFile(File(staged.dir, it.fileName)).toString()) }
          }
        )
      }
      error != null -> Arguments.createMap().apply { putString("error", error) }
      else -> null
    }
  }
}
