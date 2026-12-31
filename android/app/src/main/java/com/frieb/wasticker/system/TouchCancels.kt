/** Tells native views that Android took the current touch away (home gesture, notification shade). */
package com.frieb.wasticker.system

/**
 * React Native Gesture Handler swallows ACTION_CANCEL at its root view, so a view that handles touches
 * itself never hears that the finger is gone. MainActivity sees every event first and passes it on here.
 * Main thread only.
 */
object TouchCancels {
  private val listeners = LinkedHashSet<() -> Unit>()

  fun add(listener: () -> Unit) {
    listeners.add(listener)
  }

  fun remove(listener: () -> Unit) {
    listeners.remove(listener)
  }

  /** Works on a copy: a listener may remove itself. */
  fun send() {
    for (listener in listeners.toList()) listener()
  }
}
