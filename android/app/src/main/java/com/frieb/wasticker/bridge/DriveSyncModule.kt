package com.frieb.wasticker.bridge

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.frieb.wasticker.packs.sync.DriveAuth
import com.frieb.wasticker.packs.sync.DriveRest
import com.frieb.wasticker.packs.sync.PackSync
import com.google.android.gms.common.api.ApiException
import java.util.concurrent.Executors

/**
 * "Mit Google Drive abgleichen" in the settings: connect (Google's consent dialog), switch off,
 * status and one sync run. Typed wrapper in src/native/driveSync.ts.
 */
class DriveSyncModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), ActivityEventListener {

  companion object {
    private const val REQ_AUTH = 49311
    private const val PREFS = "drive_sync"
  }

  private val worker = Executors.newSingleThreadExecutor()
  private var connectPromise: Promise? = null

  init {
    reactContext.addActivityEventListener(this)
  }

  override fun getName(): String = "DriveSyncModule"

  override fun invalidate() {
    reactContext.removeActivityEventListener(this)
    super.invalidate()
  }

  private fun prefs() = reactContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  /** {enabled, account, lastSync, wifiOnly}. */
  @ReactMethod
  fun status(promise: Promise) {
    promise.resolve(statusMap())
  }

  private fun statusMap(): WritableMap = Arguments.createMap().apply {
    putBoolean("enabled", prefs().getBoolean("enabled", false))
    putString("account", prefs().getString("account", null))
    putDouble("lastSync", PackSync.base(reactContext).lastSync.toDouble())
    putBoolean("wifiOnly", prefs().getBoolean("wifiOnly", false))
  }

  /** "Nur im WLAN": with mobile data (a metered network) the sync waits. */
  @ReactMethod
  fun setWifiOnly(on: Boolean, promise: Promise) {
    prefs().edit().putBoolean("wifiOnly", on).apply()
    promise.resolve(statusMap())
  }

  private fun waitsForWifi(): Boolean {
    if (!prefs().getBoolean("wifiOnly", false)) return false
    val cm = reactContext.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return false
    return cm.isActiveNetworkMetered
  }

  /**
   * Asks Google for Drive access (dialog the first time); resolves the status as soon as the account is
   * known, or null when cancelled. The first sync then runs from JS like every other one, so the page
   * never waits for it.
   */
  @ReactMethod
  fun connect(promise: Promise) {
    val act = reactContext.currentActivity ?: return promise.reject("NO_ACTIVITY", "App ist nicht im Vordergrund.")
    DriveAuth.authorize(act)
      .addOnSuccessListener { result ->
        if (result.hasResolution()) {
          connectPromise = promise
          try {
            act.startIntentSenderForResult(result.pendingIntent!!.intentSender, REQ_AUTH, null, 0, 0, 0, null)
          } catch (e: Throwable) {
            connectPromise = null
            promise.reject("AUTH_ERR", e.message, e)
          }
        } else {
          finishConnect(result.accessToken, promise)
        }
      }
      .addOnFailureListener { e -> promise.reject("AUTH_ERR", authMessage(e), e) }
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode != REQ_AUTH) return
    val prom = connectPromise ?: return
    connectPromise = null
    if (resultCode != Activity.RESULT_OK) return prom.resolve(null)
    try {
      finishConnect(DriveAuth.fromIntent(reactContext, data).accessToken, prom)
    } catch (e: Throwable) {
      prom.reject("AUTH_ERR", authMessage(e), e)
    }
  }

  override fun onNewIntent(intent: Intent) {}

  private fun finishConnect(token: String?, promise: Promise) {
    if (token == null) return promise.reject("AUTH_ERR", "Google hat keinen Zugriff gegeben.")
    worker.execute {
      try {
        val drive = DriveRest(token)
        val account = drive.email()
        prefs().edit().putBoolean("enabled", true).putString("account", account).apply()
        promise.resolve(statusMap())
      } catch (e: Throwable) {
        promise.reject("SYNC_ERR", e.message ?: "Abgleich fehlgeschlagen.", e)
      }
    }
  }

  /** Switches the sync off on this device; the packs and the Drive copy stay. */
  @ReactMethod
  fun disconnect(promise: Promise) {
    prefs().edit().putBoolean("enabled", false).remove("account").apply()
    PackSync.reset(reactContext)
    promise.resolve(statusMap())
  }

  /** One sync run; resolves {uploaded, downloaded, deleted, copies, merged}, or null when the sync is off. */
  @ReactMethod
  fun syncNow(promise: Promise) {
    if (!prefs().getBoolean("enabled", false)) return promise.resolve(null)
    if (waitsForWifi()) return promise.reject("WAIT_WIFI", "Wartet auf WLAN.")
    worker.execute {
      try {
        val summary = runWithToken()
        promise.resolve(
          Arguments.createMap().apply {
            putInt("uploaded", summary.uploaded)
            putInt("downloaded", summary.downloaded)
            putInt("deleted", summary.deleted)
            putInt("copies", summary.copies)
            putInt("merged", summary.merged)
            putInt("failed", summary.failed)
          },
        )
      } catch (e: NeedsConsent) {
        promise.reject("NEEDS_CONSENT", e.message, e)
      } catch (e: Throwable) {
        promise.reject("SYNC_ERR", e.message ?: "Abgleich fehlgeschlagen.", e)
      }
    }
  }

  private class NeedsConsent : Exception("Bitte Google Drive in den Einstellungen neu verbinden.")

  /** Silent token; a rejected token is cleared and fetched once more. */
  private fun runWithToken(): PackSync.Summary {
    val account = prefs().getString("account", null)
    repeat(2) { attempt ->
      val token = DriveAuth.silentToken(reactContext) ?: throw NeedsConsent()
      try {
        return PackSync.run(reactContext, DriveRest(token), account)
      } catch (e: DriveRest.AuthExpired) {
        DriveAuth.clearToken(reactContext, token)
        if (attempt == 1) throw NeedsConsent()
      }
    }
    throw NeedsConsent()
  }

  private fun authMessage(e: Throwable): String =
    if (e is ApiException && e.statusCode == 10) {
      "Google kennt diese App-Version noch nicht (Einrichtung in der Google Cloud fehlt)."
    } else {
      e.message ?: "Anmeldung bei Google fehlgeschlagen."
    }
}
