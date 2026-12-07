package com.frieb.wasticker.bridge

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.frieb.wasticker.packs.IncomingPack
import com.frieb.wasticker.packs.PackBackup
import com.frieb.wasticker.packs.PackShare
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.StickerShare
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.OutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.Executors

/**
 * "Alle Packs sichern" / "Packs wiederherstellen" via the system file dialogs, so the
 * person picks the place (Downloads, Google Drive …). Typed wrapper in src/native/packBackup.ts.
 */
class PackBackupModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), ActivityEventListener {

  companion object {
    private const val REQ_EXPORT = 49301
    private const val REQ_IMPORT = 49302
  }

  private val worker = Executors.newSingleThreadExecutor()
  private var exportPromise: Promise? = null

  /** Packs the running "Speichern unter" saves; null = all packs. */
  private var exportIds: Set<String>? = null
  private var importPromise: Promise? = null

  init {
    reactContext.addActivityEventListener(this)
  }

  override fun getName(): String = "PackBackupModule"

  override fun invalidate() {
    reactContext.removeActivityEventListener(this)
    super.invalidate()
  }

  /** Opens "Speichern unter"; resolves the number of saved packs, or 0 when cancelled. */
  @ReactMethod
  fun exportAll(promise: Promise) = startExport(null, promise)

  /** Like [exportAll], for the packs chosen in the pack list ("Sichern" in the selection bar). */
  @ReactMethod
  fun exportPacks(ids: ReadableArray, promise: Promise) = startExport(idSet(ids), promise)

  /**
   * "Teilen" for several packs: one backup file with the chosen packs, handed to the share
   * sheet. Instant-Sticker opens it with "Packs wiederherstellen". Resolves the pack count.
   */
  @ReactMethod
  fun sharePacks(ids: ReadableArray, promise: Promise) {
    val act = reactContext.currentActivity ?: return promise.reject("NO_ACTIVITY", "App ist nicht im Vordergrund.")
    val wanted = idSet(ids)
    worker.execute {
      try {
        val dir = StickerShare.freshShareDir(reactContext)
        val file = File(dir, "Instant-Sticker-Packs-${today()}.zip")
        val count = file.outputStream().use { writeBackup(reactContext, it, wanted) }
        if (count == 0) return@execute promise.reject("NO_PACKS", "Die Packs haben noch keine Sticker.")
        val intent = StickerShare.shareFiles(reactContext, listOf(file), "application/zip", null, "Packs teilen")
        act.runOnUiThread {
          try {
            act.startActivity(intent)
            promise.resolve(count)
          } catch (e: Throwable) {
            promise.reject("SHARE_ERR", e.message, e)
          }
        }
      } catch (e: Throwable) {
        promise.reject("SHARE_ERR", e.message ?: "Packs konnten nicht geteilt werden.", e)
      }
    }
  }

  private fun idSet(ids: ReadableArray): Set<String> = (0 until ids.size()).mapNotNull { ids.getString(it) }.toSet()

  private fun today(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

  private fun startExport(ids: Set<String>?, promise: Promise) {
    val act = reactContext.currentActivity ?: return promise.reject("NO_ACTIVITY", "App ist nicht im Vordergrund.")
    if (packsWithStickers(reactContext, ids).isEmpty()) {
      return promise.reject("NO_PACKS", "Es gibt noch keine Packs mit Stickern.")
    }
    val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
      addCategory(Intent.CATEGORY_OPENABLE)
      type = "application/zip"
      putExtra(Intent.EXTRA_TITLE, "Instant-Sticker-Sicherung-${today()}.zip")
    }
    exportPromise = promise
    exportIds = ids
    try {
      act.startActivityForResult(intent, REQ_EXPORT)
    } catch (e: Throwable) {
      exportPromise = null
      promise.reject("EXPORT_ERR", e.message, e)
    }
  }

  /** Opens the file picker; resolves {imported, skipped}, or null when cancelled. */
  @ReactMethod
  fun importBackup(promise: Promise) {
    val act = reactContext.currentActivity ?: return promise.reject("NO_ACTIVITY", "App ist nicht im Vordergrund.")
    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
      addCategory(Intent.CATEGORY_OPENABLE)
      type = "*/*"
      putExtra(Intent.EXTRA_MIME_TYPES, IncomingPack.MIME_TYPES.toTypedArray())
    }
    importPromise = promise
    try {
      act.startActivityForResult(intent, REQ_IMPORT)
    } catch (e: Throwable) {
      importPromise = null
      promise.reject("IMPORT_ERR", e.message, e)
    }
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    val uri = data?.data
    when (requestCode) {
      REQ_EXPORT -> {
        val prom = exportPromise ?: return
        val ids = exportIds
        exportPromise = null
        exportIds = null
        if (resultCode != Activity.RESULT_OK || uri == null) return prom.resolve(0)
        worker.execute {
          try {
            val out = reactContext.contentResolver.openOutputStream(uri, "wt")
              ?: throw IllegalStateException("Datei konnte nicht angelegt werden.")
            prom.resolve(out.use { writeBackup(reactContext, it, ids) })
          } catch (e: Throwable) {
            prom.reject("EXPORT_ERR", e.message ?: "Sicherung konnte nicht gespeichert werden.", e)
          }
        }
      }
      REQ_IMPORT -> {
        val prom = importPromise ?: return
        importPromise = null
        if (resultCode != Activity.RESULT_OK || uri == null) return prom.resolve(null)
        worker.execute {
          try {
            prom.resolve(restore(reactContext, uri))
          } catch (e: IllegalArgumentException) {
            prom.reject("IMPORT_INVALID", e.message ?: "Das ist keine gültige Sicherung.", e)
          } catch (e: Throwable) {
            prom.reject("IMPORT_ERR", "Die Sicherung konnte nicht gelesen werden.", e)
          }
        }
      }
    }
  }

  override fun onNewIntent(intent: Intent) {}

  /** Packs with at least one sticker; only those in [ids] when given. */
  private fun packsWithStickers(context: Context, ids: Set<String>? = null) =
    StickerPackStore.loadPacks(context).filter { p ->
      (ids == null || p.identifier in ids) && p.stickers.any { !it.isPlaceholder }
    }

  private fun writeBackup(context: Context, out: OutputStream, ids: Set<String>?): Int {
    val packs = packsWithStickers(context, ids).map { pack ->
      val bytes = ByteArrayOutputStream().also { PackShare.writePackFile(context, pack, true, it) }.toByteArray()
      pack.name to bytes
    }
    PackBackup.write(out, packs)
    return packs.size
  }

  private fun restore(context: Context, uri: Uri): com.facebook.react.bridge.WritableMap {
    val result = context.contentResolver.openInputStream(uri)?.use { PackBackup.read(it) }
      ?: throw IllegalArgumentException("Datei nicht lesbar.")
    val temp = File(context.cacheDir, "restore_pack")
    result.packs.forEach { contents ->
      temp.deleteRecursively()
      temp.mkdirs()
      contents.files.forEach { (name, bytes) -> File(temp, name).writeBytes(bytes) }
      StickerPackStore.importPack(context, contents.manifest, temp)
    }
    temp.deleteRecursively()
    return Arguments.createMap().apply {
      putInt("imported", result.packs.size)
      putInt("skipped", result.skipped)
    }
  }
}
