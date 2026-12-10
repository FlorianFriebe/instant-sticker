package com.frieb.wasticker

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.frieb.wasticker.bridge.WaStickerShareHolder
import com.frieb.wasticker.capture.OverlayPrefs
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.deleteSticker

/**
 * "Später" / "Verwerfen" buttons of older Sticker-Magnet notifications. The compact
 * notification has only "Sticker erstellen"; this stays for ones already posted.
 */
class CaptureActionReceiver : BroadcastReceiver() {

  companion object {
    const val ACTION_LATER = "com.frieb.wasticker.CAPTURE_LATER"
    const val ACTION_DISCARD = "com.frieb.wasticker.CAPTURE_DISCARD"
    const val EXTRA_URI = "com.frieb.wasticker.CAPTURE_URI"
    const val EXTRA_NOTIFICATION_ID = "com.frieb.wasticker.NOTIFICATION_ID"

    /** Express-Magnet "Rückgängig": removes the sticker just saved. */
    const val ACTION_UNDO_EXPRESS = "com.frieb.wasticker.EXPRESS_UNDO"
    const val EXTRA_PACK_ID = "com.frieb.wasticker.PACK_ID"
    const val EXTRA_FILE_NAME = "com.frieb.wasticker.FILE_NAME"
  }

  override fun onReceive(context: Context, intent: Intent) {
    val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    nm.cancel(intent.getIntExtra(EXTRA_NOTIFICATION_ID, 0))
    if (intent.action == ACTION_UNDO_EXPRESS) {
      val packId = intent.getStringExtra(EXTRA_PACK_ID)
      val fileName = intent.getStringExtra(EXTRA_FILE_NAME)
      if (packId != null && fileName != null) {
        val pending = goAsync()
        Thread {
          try {
            StickerPackStore.deleteSticker(context, packId, fileName, toTrash = false)
          } catch (_: Exception) {
          } finally {
            pending.finish()
          }
        }.start()
      }
      return
    }
    if (intent.action == ACTION_DISCARD) {
      // Only drops it from the in-app inbox; the screenshot itself stays in the gallery.
      intent.getStringExtra(EXTRA_URI)?.let { OverlayPrefs.removeFromInbox(context, it) }
      WaStickerShareHolder.activeModule?.emitWatcherStateChanged(StickerCaptureWatcherService.isRunning)
    }
    // ACTION_LATER: the capture already waits in the inbox ("Gefangen"), nothing else to do.
  }
}
