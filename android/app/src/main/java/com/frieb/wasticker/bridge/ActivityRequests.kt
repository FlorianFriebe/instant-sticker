package com.frieb.wasticker.bridge

import android.Manifest
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.modules.core.PermissionAwareActivity
import com.facebook.react.modules.core.PermissionListener
import com.frieb.wasticker.StickerCaptureWatcherService
import com.frieb.wasticker.capture.OverlayPrefs
import com.frieb.wasticker.media.MediaInspector
import com.frieb.wasticker.media.SharedBatch
import com.frieb.wasticker.packs.StickerAacRepair
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.WhatsAppSoundUpdate
import com.frieb.wasticker.packs.soundReport
import com.frieb.wasticker.system.CrashLog
import java.util.concurrent.ExecutorService

/**
 * Bridge calls that wait for another screen: permission dialogs, the media picker,
 * Android's delete confirmation and WhatsApp's "add pack" dialog. Holds the open promises
 * until [onActivityResult] (forwarded by WaStickerModule) or a permission callback answers.
 */
internal class ActivityRequests(
  private val reactContext: ReactApplicationContext,
  private val worker: ExecutorService
) {

  companion object {
    private const val REQ_PICK_MEDIA = 49101
    private const val REQ_ENABLE_PACK = 49102
    private const val REQ_PERMS = 49103
    private const val REQ_DELETE_MEDIA = 49104
    private const val REQ_NOTIF_PERM = 49105
    private const val REQ_PICK_AUDIO = 49106
    private const val REQ_MIC_PERM = 49107
  }

  private var pickPromise: Promise? = null
  private var pickAudioPromise: Promise? = null
  private var pendingActivationPackId: String? = null
  private var activatePromise: Promise? = null
  private var deleteMediaPromise: Promise? = null
  private var pendingDeleteUri: String? = null

  fun requestMediaPermissions(promise: Promise) {
    val perms = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      arrayOf(
        Manifest.permission.READ_MEDIA_IMAGES,
        Manifest.permission.READ_MEDIA_VIDEO
      )
    } else {
      arrayOf(Manifest.permission.READ_EXTERNAL_STORAGE)
    }

    val alreadyGranted = perms.any {
      ContextCompat.checkSelfPermission(reactContext, it) == PackageManager.PERMISSION_GRANTED
    } ||
      (
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE &&
          ContextCompat.checkSelfPermission(
            reactContext,
            Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED
          ) == PackageManager.PERMISSION_GRANTED
        )

    if (alreadyGranted) {
      promise.resolve(true)
      return
    }

    val act = reactContext.currentActivity as? PermissionAwareActivity
    if (act == null) {
      promise.resolve(false)
      return
    }

    act.requestPermissions(
      perms,
      REQ_PERMS,
      PermissionListener { requestCode, _, grantResults ->
        if (requestCode == REQ_PERMS) {
          val ok = grantResults.any { it == PackageManager.PERMISSION_GRANTED }
          promise.resolve(ok)
          true
        } else {
          false
        }
      }
    )
  }

  fun pickMedia(promise: Promise) {
    val act = reactContext.currentActivity
    if (act == null) {
      promise.reject("NO_ACTIVITY", "Kein aktives App-Fenster verfügbar.")
      return
    }
    pickPromise = promise
    try {
      val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
        type = "*/*"
        putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("image/*", "video/*"))
        // Several at once: the first opens in the editor, the rest wait in the inbox.
        putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
        addCategory(Intent.CATEGORY_OPENABLE)
      }
      act.startActivityForResult(Intent.createChooser(intent, "Bild, GIF oder Video wählen"), REQ_PICK_MEDIA)
    } catch (e: Exception) {
      pickPromise = null
      promise.reject("PICK_ERR", e.message, e)
    }
  }

  /** "Aufnahme" (#345): true when the microphone may be used, asking once if needed. */
  fun requestMicPermission(promise: Promise) {
    val perm = Manifest.permission.RECORD_AUDIO
    if (ContextCompat.checkSelfPermission(reactContext, perm) == PackageManager.PERMISSION_GRANTED) {
      promise.resolve(true)
      return
    }
    val act = reactContext.currentActivity as? PermissionAwareActivity
    if (act == null) {
      promise.resolve(false)
      return
    }
    act.requestPermissions(
      arrayOf(perm),
      REQ_MIC_PERM,
      PermissionListener { requestCode, _, grantResults ->
        if (requestCode == REQ_MIC_PERM) {
          promise.resolve(grantResults.any { it == PackageManager.PERMISSION_GRANTED })
          true
        } else {
          false
        }
      },
    )
  }

  /** "Ton → Datei": the system picker for one audio file; resolves a copy in the cache, or null. */
  fun pickAudioFile(promise: Promise) {
    val act = reactContext.currentActivity
    if (act == null) {
      promise.reject("NO_ACTIVITY", "Kein aktives App-Fenster verfügbar.")
      return
    }
    pickAudioPromise = promise
    try {
      val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
        type = "*/*"
        putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("audio/*", "video/*"))
        addCategory(Intent.CATEGORY_OPENABLE)
      }
      act.startActivityForResult(Intent.createChooser(intent, "Ton wählen"), REQ_PICK_AUDIO)
    } catch (e: Exception) {
      pickAudioPromise = null
      promise.reject("PICK_ERR", e.message, e)
    }
  }

  fun deleteGalleryMedia(uriString: String, promise: Promise) {
    val act = reactContext.currentActivity
    if (act == null) {
      promise.reject("NO_ACTIVITY", "Kein aktives App-Fenster verfügbar.")
      return
    }
    try {
      val uri = Uri.parse(uriString)
      if (uri.scheme != "content") {
        OverlayPrefs.removeFromInbox(reactContext, uriString)
        promise.resolve(true)
        return
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        val pi = MediaStore.createDeleteRequest(reactContext.contentResolver, listOf(uri))
        deleteMediaPromise = promise
        pendingDeleteUri = uriString
        act.startIntentSenderForResult(
          pi.intentSender,
          REQ_DELETE_MEDIA,
          null,
          0,
          0,
          0
        )
      } else {
        val deleted = reactContext.contentResolver.delete(uri, null, null) > 0
        if (deleted) {
          OverlayPrefs.removeFromInbox(reactContext, uriString)
        }
        promise.resolve(deleted)
      }
    } catch (e: Exception) {
      deleteMediaPromise = null
      pendingDeleteUri = null
      promise.reject("DELETE_MEDIA_ERR", e.message, e)
    }
  }

  fun activatePackInWhatsApp(packIdentifier: String, promise: Promise) {
    try {
      StickerAacRepair.repairPack(reactContext, packIdentifier)
      WhatsAppSoundUpdate.refresh(reactContext)
    } catch (e: Exception) {
      promise.reject("SOUND_UPDATE_ERR", e.message, e)
      return
    }
    val pack = StickerPackStore.getPackById(reactContext, packIdentifier)
    if (pack == null) {
      promise.reject("PACK_NOT_FOUND", "Sticker-Pack nicht gefunden.")
      return
    }
    activatePromise = promise
    val ok = launchWhatsAppEnablePack(pack.identifier, pack.name)
    if (!ok) {
      activatePromise = null
      promise.reject(
        "WHATSAPP_MISSING",
        "WhatsApp konnte nicht geöffnet werden. Bitte prüfe, ob WhatsApp installiert ist."
      )
    }
  }

  /** Writes WhatsApp's refusal and every sound of the pack to the log (off the UI thread). */
  private fun logValidationError(packId: String, validationError: String) {
    worker.execute {
      runCatching {
        val pack = StickerPackStore.getPackById(reactContext, packId) ?: return@runCatching
        val dir = StickerPackStore.packDir(reactContext, packId)
        CrashLog.record(reactContext, "sounds", soundReport(dir, pack, validationError), null, markUnseen = false)
      }
    }
  }

  private fun launchWhatsAppEnablePack(packId: String, packName: String): Boolean {
    val act = reactContext.currentActivity ?: return false
    return try {
      pendingActivationPackId = packId
      act.startActivityForResult(SystemCalls.enablePackIntent(packId, packName), REQ_ENABLE_PACK)
      true
    } catch (_: ActivityNotFoundException) {
      pendingActivationPackId = null
      false
    }
  }

  fun setWatcherRunning(enabled: Boolean, promise: Promise) {
    try {
      if (!enabled) {
        StickerCaptureWatcherService.stop(reactContext)
        promise.resolve(false)
        return
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        val granted = ContextCompat.checkSelfPermission(
          reactContext,
          Manifest.permission.POST_NOTIFICATIONS
        ) == PackageManager.PERMISSION_GRANTED
        if (!granted) {
          val act = reactContext.currentActivity as? PermissionAwareActivity
          if (act != null) {
            act.requestPermissions(
              arrayOf(Manifest.permission.POST_NOTIFICATIONS),
              REQ_NOTIF_PERM,
              PermissionListener { requestCode, _, _ ->
                if (requestCode == REQ_NOTIF_PERM) {
                  StickerCaptureWatcherService.start(reactContext)
                  promise.resolve(true)
                  true
                } else {
                  false
                }
              }
            )
            return
          }
        }
      }
      StickerCaptureWatcherService.start(reactContext)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("WATCHER_ERR", e.message, e)
    }
  }

  /** Uris from a picker result: several (clip data, at most [SharedBatch.MAX_ITEMS]) or one. */
  private fun pickedUris(data: Intent?): List<Uri> {
    val clip = data?.clipData
    val many = clip?.let { c -> (0 until c.itemCount).mapNotNull { c.getItemAt(it).uri } }.orEmpty()
    return SharedBatch.limit(many.ifEmpty { listOfNotNull(data?.data) })
  }

  /** Called by WaStickerModule for every Activity result; ignores request codes it did not start. */
  fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode == REQ_PICK_MEDIA) {
      val prom = pickPromise ?: return
      pickPromise = null
      val picked = if (resultCode == Activity.RESULT_OK) pickedUris(data) else emptyList()
      val pickedUri = picked.firstOrNull()
      if (pickedUri == null) {
        prom.resolve(null)
        return
      }
      worker.runAsync(prom, "PICK_INSPECT_ERR") {
        if (picked.size > 1) {
          WaStickerShareHolder.queueInInbox(reactContext, picked.drop(1), "image/*")
          WaStickerShareHolder.activeModule?.emitWatcherStateChanged(
            StickerCaptureWatcherService.isRunning
          )
        }
        MediaInspector.inspect(reactContext, pickedUri).toWritableMap()
      }
    } else if (requestCode == REQ_PICK_AUDIO) {
      val prom = pickAudioPromise ?: return
      pickAudioPromise = null
      val picked = if (resultCode == Activity.RESULT_OK) data?.data else null
      if (picked == null) {
        prom.resolve(null)
        return
      }
      worker.runAsync(prom, "PICK_ERR") { SoundCalls.copyPickedSound(reactContext, picked) }
    } else if (requestCode == REQ_ENABLE_PACK) {
      val packId = pendingActivationPackId
      pendingActivationPackId = null
      val prom = activatePromise
      activatePromise = null
      if (resultCode == Activity.RESULT_OK && packId != null) {
        StickerPackStore.markPackAddedToWhatsApp(reactContext, packId)
        prom?.resolve(true)
      } else {
        val validationError = data?.getStringExtra("validation_error")
        if (validationError != null && packId != null) logValidationError(packId, validationError)
        if (validationError != null && prom != null) {
          prom.reject("WA_VALIDATION_ERR", validationError)
        } else {
          prom?.resolve(false)
        }
      }
    } else if (requestCode == REQ_DELETE_MEDIA) {
      val prom = deleteMediaPromise ?: return
      val uriStr = pendingDeleteUri
      deleteMediaPromise = null
      pendingDeleteUri = null
      val deleted = resultCode == Activity.RESULT_OK
      if (deleted && uriStr != null) {
        OverlayPrefs.removeFromInbox(reactContext, uriStr)
      }
      prom.resolve(deleted)
    }
  }
}
