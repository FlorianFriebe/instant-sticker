package com.frieb.wasticker.media

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import kotlin.math.abs

/**
 * Plays a built sticker sound while the editor or a pack shows the sticker ("Ton" preview).
 * One sound at a time; a new [play] stops the old one.
 */
object SoundPreview {
  /** A smaller offset is left alone: correcting it would be heard more than the offset. */
  private const val SYNC_TOLERANCE_MS = 40L

  private var player: MediaPlayer? = null

  /** The sound [player] follows the picture with ([follow]), or null while it plays on its own. */
  private var following: Uri? = null

  /** Plays [uri] from the start, looping when [loop]; [volume] 0..1. */
  @Synchronized
  fun play(
    context: Context,
    uri: Uri,
    loop: Boolean,
    volume: Float,
  ) {
    stop()
    val p = prepared(context, uri, volume)
    p.isLooping = loop
    p.setOnCompletionListener { if (!loop) stop() }
    p.start()
    player = p
  }

  /**
   * Keeps [uri] at [positionMs] while the video preview runs: starts it there, and moves it when it
   * is off by more than a video frame. Below 0 the picture stands still and the sound pauses.
   */
  @Synchronized
  fun follow(
    context: Context,
    uri: Uri,
    positionMs: Long,
  ) {
    if (SoundRecorder.isRecording()) return
    // Someone listens to a recording ([play]): it may finish first.
    if (player != null && following == null) return
    if (positionMs < 0) {
      player?.takeIf { it.isPlaying }?.pause()
      return
    }
    if (following != uri) {
      stop()
      player = prepared(context, uri, 1f)
      following = uri
    }
    val p = player ?: return
    // Past its end (the encoder rounds): silent until the next run.
    if (positionMs >= p.duration) return
    if (!p.isPlaying || abs(p.currentPosition - positionMs) > SYNC_TOLERANCE_MS) {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        p.seekTo(positionMs, MediaPlayer.SEEK_CLOSEST)
      } else {
        p.seekTo(positionMs.toInt())
      }
    }
    if (!p.isPlaying) p.start()
  }

  private fun prepared(
    context: Context,
    uri: Uri,
    volume: Float,
  ): MediaPlayer {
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
      val v = volume.coerceIn(0f, 1f)
      p.setVolume(v, v)
      p.prepare()
      return p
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
    following = null
    runCatching { p.stop() }
    p.release()
  }
}
