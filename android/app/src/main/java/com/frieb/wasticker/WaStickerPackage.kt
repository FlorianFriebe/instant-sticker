package com.frieb.wasticker

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager
import com.frieb.wasticker.bridge.CrashLogModule
import com.frieb.wasticker.bridge.CutoutOutlineViewManager
import com.frieb.wasticker.bridge.CutoutStageViewManager
import com.frieb.wasticker.bridge.DotWaveViewManager
import com.frieb.wasticker.bridge.DriveSyncModule
import com.frieb.wasticker.bridge.NativeGalleryGridViewManager
import com.frieb.wasticker.bridge.NavDropViewManager
import com.frieb.wasticker.bridge.PackBackupModule
import com.frieb.wasticker.bridge.StickerLookViewManager
import com.frieb.wasticker.bridge.WaStickerModule

/** Registers the app's native modules (WaStickerModule, CrashLogModule, PackBackupModule, DriveSyncModule) with React Native. */
class WaStickerPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(
      WaStickerModule(reactContext),
      CrashLogModule(reactContext),
      PackBackupModule(reactContext),
      DriveSyncModule(reactContext),
    )

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    listOf(
      StickerLookViewManager(),
      NativeGalleryGridViewManager(),
      DotWaveViewManager(),
      CutoutStageViewManager(),
      CutoutOutlineViewManager(),
      NavDropViewManager(),
    )
}
