package com.frieb.wasticker.bridge

import android.app.Activity
import android.app.StatusBarManager
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.frieb.wasticker.BuildConfig
import com.frieb.wasticker.R
import com.frieb.wasticker.StickerContentProvider
import com.frieb.wasticker.StickerQuickTileService
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/** System hand-offs for WaStickerModule: WhatsApp, the share sheet, the quick tile, overlay permission. */
internal object SystemCalls {
  private val STORE_INSTALLERS = setOf("com.android.vending", "com.google.android.feedback")

  /** Installed version and whether the Play Store installed it (then the store does the updates). */
  data class AppVersion(val name: String, val code: Int, val fromStore: Boolean)

  fun appVersion(context: Context): AppVersion {
    val installer = runCatching {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        context.packageManager.getInstallSourceInfo(context.packageName).installingPackageName
      } else {
        @Suppress("DEPRECATION")
        context.packageManager.getInstallerPackageName(context.packageName)
      }
    }.getOrNull()
    return AppVersion(BuildConfig.VERSION_NAME, BuildConfig.VERSION_CODE, installer in STORE_INSTALLERS)
  }

  /** True when WhatsApp or WhatsApp Business is installed. */
  fun isWhatsAppInstalled(context: Context): Boolean {
    val pm = context.packageManager
    return pm.getLaunchIntentForPackage("com.whatsapp") != null ||
      pm.getLaunchIntentForPackage("com.whatsapp.w4b") != null
  }

  /** Opens WhatsApp (or WhatsApp Business); false if neither is installed. */
  fun openWhatsApp(context: Context): Boolean {
    val pm = context.packageManager
    val launch = pm.getLaunchIntentForPackage("com.whatsapp")
      ?: pm.getLaunchIntentForPackage("com.whatsapp.w4b")
      ?: return false
    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    context.startActivity(launch)
    return true
  }

  /** Intent for WhatsApp's "add sticker pack" dialog. */
  fun enablePackIntent(packId: String, packName: String): Intent =
    Intent("com.whatsapp.intent.action.ENABLE_STICKER_PACK").apply {
      putExtra("sticker_pack_id", packId)
      putExtra("sticker_pack_authority", StickerContentProvider.AUTHORITY)
      putExtra("sticker_pack_name", packName)
    }

  /** Asks for the "draw over other apps" permission when auto-open is switched on without it. */
  fun requestOverlayPermissionIfNeeded(context: Context, autoOpenEnabled: Boolean) {
    if (!autoOpenEnabled || Settings.canDrawOverlays(context)) return
    try {
      val intent = Intent(
        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
        Uri.parse("package:${context.packageName}")
      ).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(intent)
    } catch (_: Exception) {}
  }

  /**
   * Asks the system to add the "Sticker-Magnet" quick tile. [onResult] gets "added", "already_added",
   * "dismissed" or "manual" (Android < 13 or no StatusBarManager: the person adds it by hand).
   */
  fun requestAddQuickTile(context: Context, onResult: (String) -> Unit) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
      onResult("manual")
      return
    }
    val sbm = context.getSystemService(StatusBarManager::class.java)
    if (sbm == null) {
      onResult("manual")
      return
    }
    val component = ComponentName(context, StickerQuickTileService::class.java)
    val icon = Icon.createWithResource(context, R.drawable.ic_magnet)
    sbm.requestAddTileService(
      component,
      "Sticker-Magnet",
      icon,
      context.mainExecutor
    ) { resultCode ->
      when (resultCode) {
        StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ADDED -> onResult("added")
        StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ALREADY_ADDED -> onResult("already_added")
        else -> onResult("dismissed")
      }
    }
  }

  /**
   * Starts a share intent from the visible Activity on the UI thread (the
   * system chooser did not open reliably from the app context on a worker
   * thread). Falls back to the app context when no Activity is attached.
   */
  fun startShareIntent(context: Context, act: Activity?, intent: Intent) {
    if (act == null) {
      context.startActivity(intent)
      return
    }
    intent.removeFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    val failure = arrayOfNulls<Exception>(1)
    val done = CountDownLatch(1)
    act.runOnUiThread {
      try {
        act.startActivity(intent)
      } catch (e: Exception) {
        failure[0] = e
      } finally {
        done.countDown()
      }
    }
    done.await(5, TimeUnit.SECONDS)
    failure[0]?.let {
      throw if (it is ActivityNotFoundException) IllegalStateException("Keine App zum Teilen gefunden.") else it
    }
  }
}
