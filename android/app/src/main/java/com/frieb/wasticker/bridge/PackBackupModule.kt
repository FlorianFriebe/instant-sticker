package com.frieb.wasticker.bridge

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.provider.DocumentsContract
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.frieb.wasticker.StickerWidgets
import com.frieb.wasticker.capture.OverlayPrefs
import com.frieb.wasticker.packs.BackupSettings
import com.frieb.wasticker.packs.IncomingPack
import com.frieb.wasticker.packs.PackBackup
import com.frieb.wasticker.packs.PackShare
import com.frieb.wasticker.packs.RestorePlan
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.StickerShare
import com.frieb.wasticker.packs.sync.SyncedPacks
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
  private val stagedProjects = File(reactContext.cacheDir, "restore_projects")
  private var exportPromise: Promise? = null

  /** Packs the running "Speichern unter" saves; null = all packs. */
  private var exportIds: Set<String>? = null
  private var importPromise: Promise? = null

  /** The backup read by [importBackup], waiting for the person's choices in the preview. */
  private var staged: PackBackup.Result? = null
  private var stagedLocal = emptyList<RestorePlan.Pack>()

  init {
    reactContext.addActivityEventListener(this)
  }

  override fun getName(): String = "PackBackupModule"

  override fun invalidate() {
    reactContext.removeActivityEventListener(this)
    worker.execute { clearRestore() }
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

  /**
   * Opens the file picker and reads the backup without changing anything; resolves the preview
   * (see [preview]) or null when cancelled. [applyRestore] or [discardRestore] follows.
   */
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
            val dir = File(reactContext.cacheDir, "backup_export").apply { mkdirs() }
            val file = File.createTempFile("backup_", ".zip", dir)
            try {
              val count = file.outputStream().use { writeBackup(reactContext, it, ids) }
              val out = reactContext.contentResolver.openOutputStream(uri, "wt")
                ?: throw IllegalStateException("Datei konnte nicht angelegt werden.")
              out.use { dest -> file.inputStream().use { it.copyTo(dest) } }
              prom.resolve(count)
            } finally {
              file.delete()
            }
          } catch (e: Throwable) {
            // ACTION_CREATE_DOCUMENT creates a fresh destination. Remove a failed write where the provider allows it.
            runCatching { DocumentsContract.deleteDocument(reactContext.contentResolver, uri) }
              .onFailure(e::addSuppressed)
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
            clearRestore()
            val result = reactContext.contentResolver.openInputStream(uri)?.use { PackBackup.read(it, stagedProjects) }
              ?: throw IllegalArgumentException("Datei nicht lesbar.")
            result.projects.values.forEach { projects ->
              projects.values.forEach(StickerProjectStore::prepareBackup)
            }
            val local = localPlanPacks(reactContext)
            val preview = preview(result, local)
            staged = result
            stagedLocal = local
            prom.resolve(preview)
          } catch (e: IllegalArgumentException) {
            clearRestore()
            prom.reject("IMPORT_INVALID", e.message ?: "Das ist keine gültige Sicherung.", e)
          } catch (e: Throwable) {
            clearRestore()
            prom.reject("IMPORT_ERR", e.message ?: "Die Sicherung konnte nicht gelesen werden.", e)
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

  private fun writeBackup(context: Context, out: OutputStream, ids: Set<String>?): Int = synchronized(
    StickerPackStore
  ) {
    val records = packsWithStickers(context, ids)
    val packs = records.map { pack ->
      val bytes = ByteArrayOutputStream().also { PackShare.writePackFile(context, pack, true, it) }.toByteArray()
      pack.name to bytes
    }
    if (ids == null) {
      PackBackup.write(out, packs, BackupSettings.toJson(settingsSnapshot(context))) { i, write ->
        val pack = records[i]
        pack.stickers.filterNot { it.isPlaceholder }.forEach { sticker ->
          StickerProjectStore.backupFiles(context, pack.identifier, sticker.fileName) { name, source ->
            write("${sticker.fileName}/$name", source)
          }
        }
      }
    } else {
      // Selected or shared packs keep the existing pack-only format.
      PackBackup.write(out, packs)
    }
    packs.size
  }

  private fun settingsSnapshot(context: Context) =
    BackupSettings.Snapshot(
      js = BackupSettings.JS_KEYS.mapNotNull { k -> OverlayPrefs.getAppValue(context, k)?.let { k to it } }.toMap(),
      appearance = OverlayPrefs.getAppearanceMode(context),
      haptics = OverlayPrefs.isHapticsEnabled(context),
      autoOpen = OverlayPrefs.isAutoOpenEnabled(context),
    )

  private fun localPlanPacks(context: Context) =
    packsWithStickers(context).map { RestorePlan.Pack(it.identifier, it.name, SyncedPacks.fingerprint(context, it)) }

  private fun planPack(i: Int, contents: com.frieb.wasticker.packs.PackArchive.Contents) =
    RestorePlan.Pack("backup_$i", contents.manifest.name, SyncedPacks.fingerprintOf(contents))

  /** {packs: [{name, stickers, animated, match, choice}], skipped, hasSettings}. */
  private fun preview(result: PackBackup.Result, local: List<RestorePlan.Pack>): com.facebook.react.bridge.WritableMap {
    val packs = Arguments.createArray()
    result.packs.forEachIndexed { i, contents ->
      val match = RestorePlan.match(planPack(i, contents), local)
      packs.pushMap(
        Arguments.createMap().apply {
          putString("name", contents.manifest.name)
          putInt("stickers", contents.manifest.stickers.size)
          putBoolean("animated", contents.manifest.animated)
          putString("match", match.code)
          putString("choice", RestorePlan.defaultChoice(match).code)
        },
      )
    }
    val settings = result.settings?.let { BackupSettings.parse(it) }
    return Arguments.createMap().apply {
      putArray("packs", packs)
      putInt("skipped", result.skipped)
      putBoolean("hasSettings", settings != null && !settings.isEmpty)
    }
  }

  /**
   * Restores the staged backup: [choices] holds "keep", "replace" or "skip" for each pack of the
   * preview, in order; [withSettings] also takes over the settings. Resolves {added, replaced, settings}.
   */
  @ReactMethod
  fun applyRestore(choices: ReadableArray, withSettings: Boolean, promise: Promise) {
    worker.execute {
      val result = staged ?: return@execute promise.reject("NO_RESTORE", "Keine Sicherung geöffnet.")
      try {
        promise.resolve(restore(reactContext, result, choices, withSettings))
      } catch (e: Throwable) {
        promise.reject("IMPORT_ERR", e.message ?: "Die Sicherung konnte nicht übernommen werden.", e)
      } finally {
        clearRestore()
      }
    }
  }

  /** The preview was closed without restoring. */
  @ReactMethod
  fun discardRestore(promise: Promise) {
    worker.execute {
      clearRestore()
      promise.resolve(true)
    }
  }

  private fun clearRestore() {
    staged = null
    stagedLocal = emptyList()
    stagedProjects.deleteRecursively()
    File(reactContext.cacheDir, "restore_pack").deleteRecursively()
  }

  private fun restore(
    context: Context,
    result: PackBackup.Result,
    choices: ReadableArray,
    withSettings: Boolean,
  ): com.facebook.react.bridge.WritableMap = synchronized(StickerPackStore) {
    val local = localPlanPacks(context)
    val selected = result.packs.mapIndexed { i, contents ->
      val choice = RestorePlan.Choice.of(if (i < choices.size()) choices.getString(i) else null)
        ?: RestorePlan.Choice.SKIP
      val target = if (choice ==
        RestorePlan.Choice.REPLACE
      ) {
        RestorePlan.replaceTarget(planPack(i, contents), stagedLocal)
      } else {
        null
      }
      if (choice == RestorePlan.Choice.REPLACE && (target == null || target !in local)) {
        throw IllegalStateException("Das Ziel-Pack hat sich geändert. Öffne die Sicherung erneut.")
      }
      choice to target
    }
    val targets = selected.mapNotNull { it.second?.id }
    check(targets.toSet().size == targets.size) { "Ein Pack kann nur einmal pro Wiederherstellung ersetzt werden." }
    val temp = File(context.cacheDir, "restore_pack")
    var added = 0
    var replaced = 0
    result.packs.forEachIndexed { i, contents ->
      val (choice, target) = selected[i]
      when {
        choice == RestorePlan.Choice.SKIP -> Unit
        target != null -> {
          // Same identifier: WhatsApp keeps the pack, removed stickers go to the "Mülleimer".
          val files = SyncedPacks.put(context, target.id, contents, target.name)
          result.projects[contents]?.forEach { (sticker, dir) ->
            StickerProjectStore.restoreBackup(context, target.id, files.getValue(sticker), dir)
          }
          replaced++
        }
        else -> {
          temp.deleteRecursively()
          temp.mkdirs()
          contents.files.forEach { (name, bytes) -> File(temp, name).writeBytes(bytes) }
          val id = StickerPackStore.importPack(context, contents.manifest, temp)
          result.projects[contents]?.let { projects ->
            val pack = checkNotNull(StickerPackStore.getPackById(context, id))
            contents.manifest.stickers.forEachIndexed { index, sticker ->
              projects[sticker.fileName]?.let { dir ->
                StickerProjectStore.restoreBackup(context, id, pack.stickers[index].fileName, dir)
              }
            }
          }
          added++
        }
      }
    }
    temp.deleteRecursively()
    val settings = if (withSettings) result.settings?.let { BackupSettings.parse(it) } else null
    if (settings != null) {
      settings.js.forEach { (k, v) -> OverlayPrefs.setAppValue(context, k, v) }
      settings.appearance?.let { OverlayPrefs.setAppearanceMode(context, it) }
      settings.haptics?.let { OverlayPrefs.setHapticsEnabled(context, it) }
      settings.autoOpen?.let { OverlayPrefs.setAutoOpenEnabled(context, it) }
      StickerWidgets.updateAll(context)
    }
    Arguments.createMap().apply {
      putInt("added", added)
      putInt("replaced", replaced)
      putBoolean("settings", settings != null)
    }
  }
}
