package com.frieb.wasticker

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.media.projection.MediaProjectionManager
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.widget.Toast
import androidx.core.content.ContextCompat

/**
 * Transparent helper activity that checks overlay permission and requests
 * Android's MediaProjection screen-capture consent, then immediately starts
 * StickerOverlayService and finishes so the user stays right over TikTok.
 */
class ProjectionPermissionActivity : Activity() {

  companion object {
    private const val REQ_MEDIA_PROJECTION = 59001

    fun createLaunchIntent(context: Context): Intent =
      Intent(context, ProjectionPermissionActivity::class.java).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)
      }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)

    if (!Settings.canDrawOverlays(this)) {
      Toast.makeText(
        this,
        "Bitte „Über anderen Apps einblenden“ für Instant Sticker aktivieren.",
        Toast.LENGTH_LONG
      ).show()
      try {
        val permIntent = Intent(
          Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
          Uri.parse("package:$packageName")
        ).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        startActivity(permIntent)
      } catch (_: Exception) {}
      finish()
      return
    }

    val mpm = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as? MediaProjectionManager
    if (mpm == null) {
      Toast.makeText(this, "Bildschirmaufnahme nicht verfügbar.", Toast.LENGTH_SHORT).show()
      finish()
      return
    }

    try {
      startActivityForResult(mpm.createScreenCaptureIntent(), REQ_MEDIA_PROJECTION)
    } catch (e: Exception) {
      Toast.makeText(this, "Start fehlgeschlagen: ${e.message}", Toast.LENGTH_SHORT).show()
      finish()
    }
  }

  @Deprecated("Deprecated in Java")
  override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
    super.onActivityResult(requestCode, resultCode, data)
    if (requestCode == REQ_MEDIA_PROJECTION && resultCode == RESULT_OK && data != null) {
      val svcIntent = StickerOverlayService.buildStartIntent(this, resultCode, data)
      ContextCompat.startForegroundService(this, svcIntent)
    }
    finish()
    @Suppress("DEPRECATION")
    overridePendingTransition(0, 0)
  }
}
