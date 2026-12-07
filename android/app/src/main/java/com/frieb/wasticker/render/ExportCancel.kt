package com.frieb.wasticker.render

import java.util.concurrent.atomic.AtomicBoolean

/** Thrown out of an export when the person tapped "Abbrechen"; nothing is saved. */
class ExportCancelledException : RuntimeException("Abgebrochen")

/**
 * One cancel switch for the running sticker export ("Abbrechen" in the app or in the notification).
 * The export checks it at every progress step, so cancelling stops within one frame.
 */
class ExportCancel {
  private val requested = AtomicBoolean(false)

  val isRequested: Boolean get() = requested.get()

  fun request() = requested.set(true)

  fun reset() = requested.set(false)

  /** Throws [ExportCancelledException] once cancelling was requested. */
  fun check() {
    if (requested.get()) throw ExportCancelledException()
  }

  /** [inner] that first checks for cancelling on every report. */
  fun guard(inner: ExportProgress): ExportProgress =
    ExportProgress { fraction, phase, done, total ->
      check()
      inner.report(fraction, phase, done, total)
    }

  companion object {
    /** The app runs one export at a time (single worker thread). */
    val current = ExportCancel()
  }
}
