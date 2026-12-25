package com.frieb.wasticker

import android.app.Application
import android.content.res.Configuration
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.common.ReleaseLevel
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint
import com.frieb.wasticker.system.AppProcess
import com.frieb.wasticker.system.CacheJanitor
import com.frieb.wasticker.system.CrashLog
import com.frieb.wasticker.system.HangWatchdog
import expo.modules.ApplicationLifecycleDispatcher
import expo.modules.ExpoReactHostFactory

/** App start: React Native host, the WaSticker packages, crash and hang logging, cache cleanup. */
class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    ExpoReactHostFactory.getDefaultReactHost(
      context = applicationContext,
      packageList =
      PackageList(this).packages.apply {
        add(WaStickerPackage())
      }
    )
  }

  private val isMainProcess: Boolean by lazy { AppProcess.name() == packageName }

  override fun onCreate() {
    super.onCreate()
    // The helper process of SubjectRecognitionService needs none of this.
    if (!isMainProcess) return
    CrashLog.install(this)
    HangWatchdog.install(this)
    CacheJanitor.sweepInBackground(this)
    DefaultNewArchitectureEntryPoint.releaseLevel = try {
      ReleaseLevel.valueOf(BuildConfig.REACT_NATIVE_RELEASE_LEVEL.uppercase())
    } catch (e: IllegalArgumentException) {
      ReleaseLevel.STABLE
    }
    loadReactNative(this)
    ApplicationLifecycleDispatcher.onApplicationCreate(this)
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    if (isMainProcess) ApplicationLifecycleDispatcher.onConfigurationChanged(this, newConfig)
  }
}
