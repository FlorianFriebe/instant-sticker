package com.frieb.wasticker.packs

import android.content.Context
import com.frieb.wasticker.capture.OverlayPrefs

/** Claims the first warning for an installed WhatsApp version when a pack has valid sticker sound. */
internal object StickerSoundWarning {
  private val packages = listOf("com.whatsapp", "com.whatsapp.w4b")

  /** Unknown, supported and already acknowledged versions need no warning. */
  internal fun shouldWarn(version: String?, seen: Boolean): Boolean =
    !version.isNullOrBlank() && version.first().isDigit() && !seen && !StickerSoundRules.supportsStickerSounds(version)

  @Synchronized
  fun claim(context: Context, packId: String): String? {
    val pack = StickerPackStore.getPackById(context, packId) ?: return null
    val directory = StickerPackStore.packDir(context, packId)
    if (pack.stickers.none { !it.isPlaceholder && servableSoundName(context, directory, it.soundFile).isNotEmpty() }) {
      return null
    }
    val pm = context.packageManager
    // Same preference as opening WhatsApp: consumer first, then Business.
    val packageName = packages.firstOrNull { pm.getLaunchIntentForPackage(it) != null } ?: return null

    @Suppress("DEPRECATION")
    val version = runCatching { pm.getPackageInfo(packageName, 0).versionName }.getOrNull()
    val key = "sound_warning_${packageName}_$version"
    if (!shouldWarn(version, OverlayPrefs.getAppValue(context, key) == "1")) return null
    OverlayPrefs.setAppValue(context, key, "1")
    return packageName
  }
}
