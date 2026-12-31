package com.frieb.wasticker

import android.content.Intent
import android.content.pm.ActivityInfo
import android.content.res.Configuration
import android.os.Build
import android.os.Bundle
import android.view.MotionEvent
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.frieb.wasticker.bridge.MediaDropTarget
import com.frieb.wasticker.bridge.WaStickerShareHolder
import com.frieb.wasticker.capture.MagnetRestart
import com.frieb.wasticker.media.SoundPreview
import com.frieb.wasticker.media.SoundRecorder
import com.frieb.wasticker.system.OrientationPolicy
import com.frieb.wasticker.system.TouchCancels
import expo.modules.ReactActivityDelegateWrapper

/** The one React Native activity; receives shared media and widget taps and hands them to JS. */
class MainActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    setTheme(R.style.AppTheme)
    super.onCreate(null)
    applyOrientationPolicy(resources.configuration)
    MediaDropTarget.attach(this)
    WaStickerShareHolder.handleIncomingIntent(this, intent)
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    // Folding or unfolding changes the smallest width without restarting the activity.
    applyOrientationPolicy(newConfig)
  }

  /** Phones stay portrait; tablets and unfolded foldables turn freely (see OrientationPolicy). */
  private fun applyOrientationPolicy(config: Configuration) {
    val wanted =
      if (OrientationPolicy.rotatesFreely(config.smallestScreenWidthDp)) {
        ActivityInfo.SCREEN_ORIENTATION_FULL_USER
      } else {
        ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
      }
    if (requestedOrientation != wanted) requestedOrientation = wanted
  }

  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    val handled = super.dispatchTouchEvent(event)
    if (event.actionMasked == MotionEvent.ACTION_CANCEL) TouchCancels.send()
    return handled
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    WaStickerShareHolder.handleIncomingIntent(this, intent)
  }

  override fun onResume() {
    super.onResume()
    MagnetRestart.whenAppOpens(this)
  }

  override fun onStop() {
    super.onStop()
    // Stop foreground audio preview and release the microphone whenever the app leaves the screen.
    SoundPreview.stop()
    SoundRecorder.cancel()
  }

  override fun getMainComponentName(): String = "main"

  override fun createReactActivityDelegate(): ReactActivityDelegate {
    return ReactActivityDelegateWrapper(
      this,
      BuildConfig.IS_NEW_ARCHITECTURE_ENABLED,
      object : DefaultReactActivityDelegate(
        this,
        mainComponentName,
        fabricEnabled
      ) {}
    )
  }

  override fun invokeDefaultOnBackPressed() {
    if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.R) {
      if (!moveTaskToBack(false)) {
        super.invokeDefaultOnBackPressed()
      }
      return
    }
    super.invokeDefaultOnBackPressed()
  }
}
