package com.frieb.wasticker.media

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.Uri

/**
 * Plays a built sticker sound while the editor or a pack shows the sticker ("Ton" preview).
 * One sound at a time; a new [play] stops the old one. Called from the UI thread.
 */
object SoundPreview {
  private var player: MediaPlayer? = null

  /** Plays [uri] from the start, looping when [loop]; [volume] 0..1. */
  @Synchronized
  fun play(
    context: Context,
    uri: Uri,
    loop: Boolean,
    volume: Float,
  ) {
    stop()
    val p = MediaPlayer()
    try {
      p.setAudioAttributes(
        AudioAttributes
          .Builder()
          .setUsage(AudioAttributes.USAGE_MEDIA)
          .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
          .build(),
      )
      p.setDataSource(context, uri)
      p.isLooping = loop
      val v = volume.coerceIn(0f, 1f)
      p.setVolume(v, v)
      p.setOnCompletionListener { if (!loop) stop() }
      p.prepare()
      p.start()
      player = p
    } catch (e: Exception) {
      p.release()
      throw e
    }
  }

  /** Stops and frees the player; nothing happens when none plays. */
  @Synchronized
  fun stop() {
    val p = player ?: return
    player = null
    runCatching { p.stop() }
    p.release()
  }
}
