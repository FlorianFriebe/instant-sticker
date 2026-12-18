package com.frieb.wasticker.packs

import android.content.Context
import com.frieb.wasticker.media.StickerAacRemux
import java.io.File

/** Repairs existing Android-generated sound containers without decoding or losing audio. */
internal object StickerAacRepair {
  fun repairPack(context: Context, packId: String) {
    synchronized(StickerPackStore) {
      val pack = StickerPackStore.getPackById(context, packId) ?: return
      val directory = StickerPackStore.packDir(context, packId)
      for (entry in pack.stickers) {
        val name = entry.soundFile ?: continue
        if (entry.isPlaceholder || !name.endsWith(".m4a", ignoreCase = true)) continue
        if (!StickerSoundRules.isValidName(name)) continue
        val file = File(directory, name)
        if (!file.isFile || file.length() > StickerSoundRules.MAX_BYTES) continue
        val original = runCatching { file.readBytes() }.getOrNull() ?: continue
        if (!StickerAacRemux.isAndroidContainer(original)) continue
        val fixed = StickerAacRemux.normalize(original) ?: continue
        if (StickerSoundRules.check("sound.m4a", fixed) !is StickerSoundRules.Check.Ok) continue
        // New filename and imageDataVersion are committed atomically before deleting the old file.
        StickerPackStore.setStickerSound(context, packId, entry.fileName, fixed, "m4a")
      }
    }
  }
}
