package com.frieb.wasticker

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * "Später" / "Verwerfen" buttons of older Sticker-Fang notifications. The compact
 * notification has only "Sticker erstellen"; this stays for ones already posted.
 */
class CaptureActionReceiver : BroadcastReceiver() {

  companion object {
    const val ACTION_LATER = "com.frieb.wasticker.CAPTURE_LATER"
    const val ACTION_DISCARD = "com.frieb.wasticker.CAPTURE_DISCARD"
    const val EXTRA_URI = "com.frieb.wasticker.CAPTURE_URI"
    const val EXTRA_NOTIFICATION_ID = "com.frieb.wasticker.NOTIFICATION_ID"
  }

  override fun onReceive(context: Context, intent: Intent) {
    val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    nm.cancel(intent.getIntExtra(EXTRA_NOTIFICATION_ID, 0))
    if (intent.action == ACTION_DISCARD) {
      // Only drops it from the in-app inbox; the screenshot itself stays in the gallery.
      intent.getStringExtra(EXTRA_URI)?.let { OverlayPrefs.removeFromInbox(context, it) }
      WaStickerShareHolder.activeModule?.emitWatcherStateChanged(StickerCaptureWatcherService.isRunning)
    }
    // ACTION_LATER: the capture already waits in the inbox ("Gefangen"), nothing else to do.
  }
}
