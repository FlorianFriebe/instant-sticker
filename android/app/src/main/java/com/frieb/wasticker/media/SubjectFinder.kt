/** Asks the helper process what is in a picture, and copes when that process crashes. */
package com.frieb.wasticker.media

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.graphics.Bitmap
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.Parcel
import android.os.RemoteException
import com.frieb.wasticker.SubjectRecognitionService
import java.util.concurrent.CompletableFuture
import java.util.concurrent.TimeUnit
import java.util.concurrent.locks.ReentrantLock
import kotlin.concurrent.withLock

/** The way to the helper process; replaced in tests. */
interface HelperLink {
  /** The running helper, started if needed; null when it does not start. Blocking. */
  fun connect(context: Context): IBinder?

  /** The helper crashed or is stuck: the next [connect] starts a new one. */
  fun disconnect()

  /** Not needed for now. */
  fun release()
}

/**
 * The recognition crashes on some phones in Google's native code. Then only the helper dies: it is
 * started again and asked for all subjects together, which is the simpler job.
 */
class SubjectFinder(private val link: HelperLink) {
  /** The helper crashed on every try. */
  class HelperCrash : Exception()

  /** Searching each subject on its own crashed before; not tried again until the app starts anew. */
  private var eachCrashes = false

  /** What is in [picture] (not recycled), null when the recognition is not available. Blocking. */
  @Synchronized
  fun find(context: Context, picture: Bitmap, each: Boolean, timeoutS: Long): SubjectsFound? {
    repeat(TRIES) {
      val alone = each && !eachCrashes
      val helper = link.connect(context) ?: return null
      try {
        val found = ask(helper, SubjectWire.Request(picture, alone, timeoutS))
        // After an error Google's code may still crash a moment later: the next search gets a fresh helper.
        if (found == null) link.disconnect()
        return found
      } catch (_: RemoteException) {
        link.disconnect()
        if (alone) eachCrashes = true
      } finally {
        link.release()
      }
    }
    throw HelperCrash()
  }

  private fun ask(helper: IBinder, request: SubjectWire.Request): SubjectsFound? {
    val data = Parcel.obtain()
    val reply = Parcel.obtain()
    try {
      SubjectWire.writeRequest(data, request)
      helper.transact(SubjectWire.FIND, data, reply, 0)
      return SubjectWire.readReply(reply)
    } catch (_: RuntimeException) {
      // An error the helper survived, e.g. a picture it could not read.
      return null
    } finally {
      data.recycle()
      reply.recycle()
    }
  }

  companion object {
    private const val TRIES = 2

    /** The one the app uses. */
    val shared = SubjectFinder(ServiceLink)
  }
}

/** Binds [SubjectRecognitionService] and lets it go when it was not needed for a while. */
internal object ServiceLink : HelperLink {
  private const val START_TIMEOUT_S = 20L
  private const val IDLE_MS = 45_000L

  /** Right after a crash Android may still hand out the dead helper for a moment. */
  private const val START_TRIES = 5
  private const val START_PAUSE_MS = 300L

  private class Bound(val app: Context) : ServiceConnection {
    val binder = CompletableFuture<IBinder?>()

    override fun onServiceConnected(name: ComponentName?, service: IBinder?) {
      binder.complete(service)
    }

    override fun onServiceDisconnected(name: ComponentName?) = Unit

    override fun onNullBinding(name: ComponentName?) {
      binder.complete(null)
    }
  }

  private val lock = ReentrantLock()
  private val main = Handler(Looper.getMainLooper())
  private var bound: Bound? = null

  /** Runs on the main thread, so it never waits: when the lock is taken, the helper is needed again. */
  private val letGo = Runnable {
    if (lock.tryLock()) {
      try {
        disconnect()
      } finally {
        lock.unlock()
      }
    }
  }

  override fun connect(context: Context): IBinder? = lock.withLock {
    main.removeCallbacks(letGo)
    repeat(START_TRIES) {
      val link = bound ?: bind(context.applicationContext) ?: return null
      val binder = runCatching { link.binder.get(START_TIMEOUT_S, TimeUnit.SECONDS) }.getOrNull()
      if (binder != null && binder.pingBinder()) return binder
      disconnect()
      if (binder == null) return null
      Thread.sleep(START_PAUSE_MS)
    }
    null
  }

  override fun release() {
    main.removeCallbacks(letGo)
    main.postDelayed(letGo, IDLE_MS)
  }

  private fun bind(app: Context): Bound? {
    val link = Bound(app)
    val intent = Intent(app, SubjectRecognitionService::class.java)
    val started = runCatching { app.bindService(intent, link, Context.BIND_AUTO_CREATE) }.getOrDefault(false)
    if (!started) {
      runCatching { app.unbindService(link) }
      return null
    }
    bound = link
    return link
  }

  override fun disconnect() = lock.withLock {
    bound?.let { runCatching { it.app.unbindService(it) } }
    bound = null
  }
}
