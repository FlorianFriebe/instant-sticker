package com.frieb.wasticker.capture

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.net.Uri
import java.io.File
import java.io.FileOutputStream

/**
 * Apps with a launcher icon, for "Nur bestimmte Apps → Andere App suchen": name, package and a
 * small icon PNG in the cache (written once per app). Sorted by name.
 */
internal object InstalledApps {
  data class App(val label: String, val packageName: String, val iconUri: String?)

  private const val ICON_PX = 96

  fun list(context: Context): List<App> {
    val pm = context.packageManager
    val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
    val dir = File(context.cacheDir, "app_icons").apply { mkdirs() }
    val seen = HashSet<String>()
    val apps = ArrayList<App>()
    for (info in pm.queryIntentActivities(launcher, 0)) {
      val pkg = info.activityInfo?.packageName ?: continue
      if (pkg == context.packageName || !seen.add(pkg)) continue
      val label = info.loadLabel(pm)?.toString()?.trim().orEmpty()
      if (label.isEmpty()) continue
      val file = File(dir, "$pkg.png")
      val icon = try {
        if (!file.exists()) writeIcon(info.loadIcon(pm), file)
        Uri.fromFile(file).toString()
      } catch (_: Exception) {
        null
      }
      apps.add(App(label, pkg, icon))
    }
    return apps.sortedBy { it.label.lowercase() }
  }

  private fun writeIcon(drawable: android.graphics.drawable.Drawable, file: File) {
    val bmp = Bitmap.createBitmap(ICON_PX, ICON_PX, Bitmap.Config.ARGB_8888)
    drawable.setBounds(0, 0, ICON_PX, ICON_PX)
    drawable.draw(Canvas(bmp))
    FileOutputStream(file).use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
    bmp.recycle()
  }
}
