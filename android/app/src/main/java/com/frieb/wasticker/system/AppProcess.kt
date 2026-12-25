/** Tells which of the app's processes the code runs in: the app itself or the helper for the subject recognition. */
package com.frieb.wasticker.system

import android.app.Application
import android.os.Build
import java.io.File

object AppProcess {
  /** The package name for the app itself, with ":…" behind it for a helper. */
  fun name(): String =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      Application.getProcessName()
    } else {
      nameIn(File("/proc/self/cmdline").readBytes())
    }

  /** `cmdline` holds the name, filled up with zero bytes. */
  internal fun nameIn(cmdline: ByteArray): String = cmdline.decodeToString().substringBefore('\u0000')
}
