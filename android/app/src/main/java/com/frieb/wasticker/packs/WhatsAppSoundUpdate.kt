package com.frieb.wasticker.packs

import android.content.Context
import com.frieb.wasticker.capture.OverlayPrefs

/** Refreshes sound packs once when the installed consumer WhatsApp gains sound support. */
internal object WhatsAppSoundUpdate {
  private const val VERSION_KEY = "last_whatsapp_version"

  @Suppress("DEPRECATION")
  fun installedVersion(context: Context, packageName: String): String? =
    runCatching { context.packageManager.getPackageInfo(packageName, 0).versionName }.getOrNull()

  fun refresh(context: Context) =
    refresh(context, installedVersion(context, StickerSoundRules.WHATSAPP_PACKAGE))

  internal fun refresh(context: Context, current: String?) {
    synchronized(StickerPackStore) {
      val old = OverlayPrefs.getAppValue(context, VERSION_KEY)
      if (current == old) return
      if (StickerSoundRules.crossedSoundSupport(old, current)) {
        val packs = StickerPackStore.loadPacks(context)
        val changed = packs.filter { hasServableSound(context, it) }
        changed.forEach { it.imageDataVersion += 1L }
        if (changed.isNotEmpty()) StickerPackStore.savePacks(context, packs)
        OverlayPrefs.setAppValue(context, VERSION_KEY, current)
        changed.forEach { StickerPackStore.notifyProviderChanged(context, it.identifier) }
      } else {
        OverlayPrefs.setAppValue(context, VERSION_KEY, current)
      }
    }
  }

  fun hasServableSound(context: Context, pack: StickerPackStore.PackRecord): Boolean {
    val directory = StickerPackStore.packDir(context, pack.identifier)
    return pack.stickers.any { !it.isPlaceholder && servableSoundName(context, directory, it.soundFile).isNotEmpty() }
  }
}
