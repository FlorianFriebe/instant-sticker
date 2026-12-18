package com.frieb.wasticker.packs

import android.content.Context
import com.frieb.wasticker.capture.OverlayPrefs

/** Claims the first warning for an installed WhatsApp version when a pack has valid sticker sound. */
internal object StickerSoundWarning {
  /** Unknown, supported and already acknowledged consumer versions need no warning. */
  internal fun shouldWarn(version: String?, seen: Boolean): Boolean =
    !version.isNullOrBlank() && version.first().isDigit() && !seen && !StickerSoundRules.supportsStickerSounds(version)

  internal fun shouldWarnBusiness(consumerInstalled: Boolean, version: String?, seen: Boolean): Boolean =
    !consumerInstalled &&
      !version.isNullOrBlank() &&
      !seen &&
      !StickerSoundRules.soundsAllowedFor(StickerSoundRules.BUSINESS_PACKAGE, version)

  @Synchronized
  fun claim(context: Context, packId: String, activating: Boolean): String? {
    val pack = StickerPackStore.getPackById(context, packId) ?: return null
    if (!WhatsAppSoundUpdate.hasServableSound(context, pack)) return null
    val consumer = StickerSoundRules.WHATSAPP_PACKAGE
    val business = StickerSoundRules.BUSINESS_PACKAGE
    val version = WhatsAppSoundUpdate.installedVersion(context, consumer)
    if (version != null || context.packageManager.getLaunchIntentForPackage(consumer) != null) {
      val key = "sound_warning_${consumer}_$version"
      if (!shouldWarn(version, OverlayPrefs.getAppValue(context, key) == "1")) return null
      OverlayPrefs.setAppValue(context, key, "1")
      return consumer
    }
    if (!activating) return null
    val businessVersion = WhatsAppSoundUpdate.installedVersion(context, business)
    val key = "sound_warning_business_$businessVersion"
    if (!shouldWarnBusiness(false, businessVersion, OverlayPrefs.getAppValue(context, key) == "1")) return null
    OverlayPrefs.setAppValue(context, key, "1")
    return business
  }
}
