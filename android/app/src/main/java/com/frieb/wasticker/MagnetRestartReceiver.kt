package com.frieb.wasticker

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.frieb.wasticker.capture.MagnetRestart

/** Called by Android after a phone restart and after an app update: switches the Sticker-Magnet on again. */
class MagnetRestartReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    MagnetRestart.afterSystemEvent(context, intent.action)
  }
}
