/** Lets only one heavy cut-out job run at a time, whoever asks: crop, "Freistellen", preview or saving. */
package com.frieb.wasticker.media

import java.util.concurrent.locks.ReentrantLock
import kotlin.concurrent.withLock

/**
 * Two recognitions at once mean two graphics pipelines and twice the memory inside the app's own
 * process, and a crash in there closes the whole app. Fair, so nobody waits forever. Reentrant,
 * because building a cut-out may need a recognition itself.
 */
object CutoutTurn {
  private val lock = ReentrantLock(true)

  fun <T> take(job: () -> T): T = lock.withLock(job)
}
