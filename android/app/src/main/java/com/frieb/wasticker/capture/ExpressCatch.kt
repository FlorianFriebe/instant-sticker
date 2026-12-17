package com.frieb.wasticker.capture

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import com.frieb.wasticker.CaptureActionReceiver
import com.frieb.wasticker.MainActivity
import com.frieb.wasticker.R
import com.frieb.wasticker.StickerCaptureWatcherService
import com.frieb.wasticker.bridge.WaStickerShareHolder
import com.frieb.wasticker.media.SmartCropDetector
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.addEncodedSticker
import com.frieb.wasticker.render.ExportQuality
import com.frieb.wasticker.render.WebpStickerEngine

/**
 * "Express-Magnet": a caught screenshot becomes a sticker right away, with the auto crop and the
 * look of "Mein Stil" (else rounded corners), in the pack "Sticker-Magnet". A notice offers "Bearbeiten" and "Rückgängig".
 */
internal object ExpressCatch {
  const val PACK_NAME = "Sticker-Magnet"

  /** Name of the pack before the rename (until v2.1.15x); such packs keep being filled. */
  private const val OLD_PACK_NAME = "Sticker-Fang"
  private const val CHANNEL = "express_catch"
  private const val NOTIF_ID = 49320
  private const val EMOJI = "😂"

  /** Saves [uri] as a sticker; false when it failed (the caller then falls back to the inbox). */
  fun save(context: Context, uri: Uri): Boolean = try {
    val crop = SmartCropDetector.detectForUri(context, uri, "image")
    // "Mein Stil" (its switched-on rounding, outline and look), else the fixed rounding.
    val style = ExpressStyle.parse(OverlayPrefs.getAppValue(context, ExpressStyle.KEY))
    val spec = WebpStickerEngine.CropStyleSpec(
      cropX = crop.x,
      cropY = crop.y,
      cropWidth = crop.width,
      cropHeight = crop.height,
      cornerRadiusRatio = style.cornerRadiusRatio,
      cornerRadii = style.cornerRadii,
      borderStyle = style.borderStyle,
      borderWidthPx = style.borderWidthPx,
      borderColor = style.borderColor,
      borderKind = style.borderKind,
      borderGapPx = style.borderGapPx,
      look = style.look
    )
    val quality = ExportQuality.fromSetting(OverlayPrefs.getAppValue(context, ExportQuality.KEY))
    val encoded = WebpStickerEngine.createStaticSticker(context, uri, spec, quality)
    val outcome = try {
      StickerPackStore.addEncodedSticker(
        context = context,
        stickerBytes = encoded.bytes,
        preview512 = encoded.previewBitmap,
        animated = false,
        emojis = listOf(EMOJI),
        preferredPackId = fangPackId(context)
      )
    } finally {
      if (!encoded.previewBitmap.isRecycled) encoded.previewBitmap.recycle()
    }
    notify(context, uri, outcome)
    WaStickerShareHolder.activeModule?.emitWatcherStateChanged(StickerCaptureWatcherService.isRunning)
    true
  } catch (_: Exception) {
    false
  }

  /** The static "Sticker-Magnet" pack with room, made when there is none. */
  private fun fangPackId(context: Context): String {
    val existing = StickerPackStore.loadPacks(context).lastOrNull { p ->
      val ours = p.name == PACK_NAME || p.name == OLD_PACK_NAME
      !p.animated && ours && p.stickers.count { !it.isPlaceholder } < StickerPackStore.MAX_STICKERS
    }
    return existing?.identifier ?: StickerPackStore.createCustomPack(context, PACK_NAME, false).identifier
  }

  private fun notify(context: Context, source: Uri, outcome: StickerPackStore.AddedStickerOutcome) {
    try {
      val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        nm.createNotificationChannel(
          NotificationChannel(CHANNEL, "Express-Magnet", NotificationManager.IMPORTANCE_DEFAULT).apply {
            description = "Meldet Sticker, die Express-Magnet direkt gespeichert hat"
          }
        )
      }
      val edit = PendingIntent.getActivity(
        context,
        NOTIF_ID,
        Intent(context, MainActivity::class.java).apply {
          action = Intent.ACTION_SEND
          type = "image/*"
          putExtra(Intent.EXTRA_STREAM, source)
          putExtra("com.frieb.wasticker.FROM_WATCHER", true)
          addFlags(
            Intent.FLAG_ACTIVITY_NEW_TASK or
              Intent.FLAG_ACTIVITY_SINGLE_TOP or
              Intent.FLAG_GRANT_READ_URI_PERMISSION
          )
        },
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      val undo = PendingIntent.getBroadcast(
        context,
        NOTIF_ID + 1,
        Intent(context, CaptureActionReceiver::class.java).apply {
          action = CaptureActionReceiver.ACTION_UNDO_EXPRESS
          putExtra(CaptureActionReceiver.EXTRA_PACK_ID, outcome.pack.identifier)
          putExtra(CaptureActionReceiver.EXTRA_FILE_NAME, outcome.entry.fileName)
          putExtra(CaptureActionReceiver.EXTRA_NOTIFICATION_ID, NOTIF_ID)
        },
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        Notification.Builder(context, CHANNEL)
      } else {
        @Suppress("DEPRECATION")
        Notification.Builder(context)
      }
      builder
        .setContentTitle("Sticker gespeichert")
        .setContentText("In „${outcome.pack.name}“. Bearbeiten öffnet den Screenshot im Editor.")
        .setSmallIcon(R.drawable.ic_stat_magnet)
        .setColor(context.getColor(R.color.colorPrimary))
        .setContentIntent(edit)
        .setAutoCancel(true)
        .addAction(Notification.Action.Builder(null, "Bearbeiten", edit).build())
        .addAction(Notification.Action.Builder(null, "Rückgängig", undo).build())
      android.graphics.BitmapFactory.decodeFile(outcome.stickerFile.absolutePath)?.let { builder.setLargeIcon(it) }
      nm.notify(NOTIF_ID, builder.build())
    } catch (_: Exception) {
      // No notification permission: the sticker is saved anyway.
    }
  }
}
