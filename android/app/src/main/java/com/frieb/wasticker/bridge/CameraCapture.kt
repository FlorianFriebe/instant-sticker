package com.frieb.wasticker.bridge

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.MediaStore
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.frieb.wasticker.media.MediaInspector
import java.io.File
import java.util.concurrent.ExecutorService

/**
 * "Foto aufnehmen": opens the phone's camera app, which writes the photo into our cache
 * (shared through the FileProvider), then resolves it inspected like any picked media.
 * Needs no camera permission: the camera app takes the picture, not us.
 */
internal class CameraCapture(
  private val reactContext: ReactApplicationContext,
  private val worker: ExecutorService,
) {
  companion object {
    const val REQ_CAMERA = 49106

    /** Cache folder for photos taken here (CacheJanitor clears it after a day). */
    const val DIR = "camera"

    /** Fresh, empty file for the next photo; older ones in the folder are dropped. */
    fun newPhotoFile(context: Context): File {
      val dir = File(context.cacheDir, DIR).apply { mkdirs() }
      dir.listFiles()?.forEach { it.delete() }
      return File(dir, "photo_${System.currentTimeMillis()}.jpg")
    }
  }

  private var promise: Promise? = null
  private var file: File? = null

  fun takePhoto(promise: Promise) {
    val act = reactContext.currentActivity
    if (act == null) {
      promise.reject("NO_ACTIVITY", "Kein aktives App-Fenster verfügbar.")
      return
    }
    try {
      val out = newPhotoFile(reactContext)
      val uri: Uri = FileProvider.getUriForFile(reactContext, "${reactContext.packageName}.share", out)
      val intent =
        Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
          putExtra(MediaStore.EXTRA_OUTPUT, uri)
          addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
      this.promise = promise
      this.file = out
      act.startActivityForResult(intent, REQ_CAMERA)
    } catch (e: ActivityNotFoundException) {
      this.promise = null
      promise.reject("NO_CAMERA", "Auf diesem Handy wurde keine Kamera-App gefunden.", e)
    } catch (e: Exception) {
      this.promise = null
      promise.reject("CAMERA_ERR", e.message ?: "Kamera konnte nicht geöffnet werden.", e)
    }
  }

  /** Forwarded by WaStickerModule; ignores results it did not start. */
  fun onActivityResult(
    requestCode: Int,
    resultCode: Int,
  ) {
    if (requestCode != REQ_CAMERA) return
    val prom = promise ?: return
    val out = file
    promise = null
    file = null
    if (resultCode != Activity.RESULT_OK || out == null || !out.exists() || out.length() == 0L) {
      out?.delete()
      prom.resolve(null)
      return
    }
    worker.runAsync(prom, "CAMERA_ERR") {
      MediaInspector.inspect(reactContext, Uri.fromFile(out)).toWritableMap()
    }
  }
}
