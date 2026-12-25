/** Runs Google's subject recognition in a process of its own, so a crash in there cannot close the app. */
package com.frieb.wasticker

import android.app.Service
import android.content.Intent
import android.graphics.Bitmap
import android.os.Binder
import android.os.IBinder
import android.os.Parcel
import com.frieb.wasticker.media.SubjectRecognizer
import com.frieb.wasticker.media.SubjectWire
import com.frieb.wasticker.media.SubjectsFound
import com.frieb.wasticker.system.HangWatchdog
import kotlin.system.exitProcess

/**
 * Bound by [com.frieb.wasticker.media.SubjectFinder] only while it is needed. The recognition is
 * native code from Google Play services; on some phones it crashes, and it takes a lot of memory.
 */
class SubjectRecognitionService : Service() {
  private val recognizer by lazy { SubjectRecognizer(applicationContext) }

  private val binder =
    object : Binder() {
      override fun onTransact(code: Int, data: Parcel, reply: Parcel?, flags: Int): Boolean {
        if (code != SubjectWire.FIND || reply == null) return super.onTransact(code, data, reply, flags)
        SubjectWire.writeReply(reply, find(SubjectWire.readRequest(data)))
        return true
      }
    }

  override fun onBind(intent: Intent?): IBinder = binder

  private fun find(request: SubjectWire.Request): SubjectsFound? {
    val picture = request.picture
    // For the crash log: what ran here if this process ends.
    val what = "Motiverkennung ${if (request.each) "einzeln" else "zusammen"}, ${picture.width} x ${picture.height}"
    HangWatchdog.markBusy(this, what)
    // An ordinary copy: the shared memory it came in belongs to the call.
    val own = picture.copy(Bitmap.Config.ARGB_8888, false)
    picture.recycle()
    return try {
      recognizer.find(own, request.each, request.timeoutS)
    } catch (_: Exception) {
      null
    } finally {
      HangWatchdog.markBusy(this, "nach $what")
    }
  }

  /** Nobody needs it any more: ends the process, which gives all its memory back at once. */
  override fun onDestroy() {
    super.onDestroy()
    exitProcess(0)
  }
}
