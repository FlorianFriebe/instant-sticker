package com.frieb.wasticker.packs

import android.content.Context
import android.content.Intent
import androidx.core.content.FileProvider
import java.io.File

/**
 * "In Telegram übernehmen": Telegram's sticker import (core.telegram.org/import-stickers).
 * Each import creates a new sticker set in Telegram; every sticker needs one emoji.
 */
internal object TelegramImport {
  const val ACTION = "org.telegram.messenger.CREATE_STICKER_PACK"
  private const val EXTRA_EMOJIS = "STICKER_EMOJIS"
  private const val EXTRA_IMPORTER = "IMPORTER"
  private const val FALLBACK_EMOJI = "🙂"

  /** One emoji per sticker: its first one, or a smiley when it has none. */
  fun emojisFor(stickerEmojis: List<List<String>>): ArrayList<String> =
    ArrayList(stickerEmojis.map { it.firstOrNull { e -> e.isNotBlank() } ?: FALLBACK_EMOJI })

  fun intent(context: Context, files: List<File>, stickerEmojis: List<List<String>>): Intent {
    val uris = ArrayList(files.map { FileProvider.getUriForFile(context, StickerShare.authority(context), it) })
    return Intent(ACTION).apply {
      type = "image/*"
      putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
      putStringArrayListExtra(EXTRA_EMOJIS, emojisFor(stickerEmojis))
      putExtra(EXTRA_IMPORTER, context.packageName)
      clipData = StickerShare.clipDataOf(uris)
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
    }
  }
}
