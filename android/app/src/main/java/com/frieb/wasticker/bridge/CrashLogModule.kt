package com.frieb.wasticker.bridge

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.frieb.wasticker.system.CrashLog

/** Bridge for the local crash log; typed wrapper in src/native/crashLog.ts. */
class CrashLogModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "CrashLogModule"

  /** JS errors (error boundary, global handler) land in the same log as native crashes. */
  @ReactMethod
  fun recordJsError(kind: String, message: String?, stack: String?, markUnseen: Boolean, promise: Promise) {
    try {
      CrashLog.record(reactContext, kind, message, stack, markUnseen)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("CRASH_LOG_ERR", e.message, e)
    }
  }

  @ReactMethod
  fun getStatus(promise: Promise) {
    val map = Arguments.createMap()
    map.putInt("count", CrashLog.count(reactContext))
    map.putBoolean("unseen", CrashLog.hasUnseen(reactContext))
    promise.resolve(map)
  }

  @ReactMethod
  fun markSeen(promise: Promise) {
    CrashLog.markSeen(reactContext)
    promise.resolve(true)
  }

  @ReactMethod
  fun clear(promise: Promise) {
    CrashLog.clear(reactContext)
    promise.resolve(true)
  }

  /** Opens the share sheet with the log; resolves false when there is nothing to send. */
  @ReactMethod
  fun share(promise: Promise) {
    try {
      val intent = CrashLog.shareIntent(reactContext)
      if (intent == null) {
        promise.resolve(false)
        return
      }
      CrashLog.markSeen(reactContext)
      reactContext.startActivity(intent)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("CRASH_SHARE_ERR", e.message, e)
    }
  }
}
