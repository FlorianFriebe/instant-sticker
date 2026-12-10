package com.frieb.wasticker.capture

/**
 * Pure decision logic for the "Sticker-Magnet an/aus" app shortcuts. Samsung Modes & Routines,
 * Tasker and the launcher's long-press menu all start these shortcuts, so they must set a fixed
 * state (never toggle) and stay invisible.
 */
object CatchShortcuts {
  const val ACTION_ON = "com.frieb.wasticker.action.CATCH_ON"
  const val ACTION_OFF = "com.frieb.wasticker.action.CATCH_OFF"

  const val TOAST_ON = "Sticker-Magnet an"
  const val TOAST_OFF = "Sticker-Magnet aus"
  const val HINT_TITLE = "Sticker-Magnet braucht Fotozugriff"
  const val HINT_TEXT = "Tippen, App öffnen und Sticker-Magnet einmal dort einschalten."

  enum class Outcome { START, STOP, ALREADY_ON, ALREADY_OFF, NEEDS_PERMISSION, IGNORE }

  fun decide(action: String?, running: Boolean, hasMediaAccess: Boolean): Outcome =
    when (action) {
      ACTION_ON -> when {
        running -> Outcome.ALREADY_ON
        !hasMediaAccess -> Outcome.NEEDS_PERMISSION
        else -> Outcome.START
      }
      ACTION_OFF -> if (running) Outcome.STOP else Outcome.ALREADY_OFF
      else -> Outcome.IGNORE
    }

  /** Short confirmation toast; null when nothing should be shown. */
  fun toastFor(outcome: Outcome): String? =
    when (outcome) {
      Outcome.START, Outcome.ALREADY_ON -> TOAST_ON
      Outcome.STOP, Outcome.ALREADY_OFF -> TOAST_OFF
      Outcome.NEEDS_PERMISSION, Outcome.IGNORE -> null
    }
}
