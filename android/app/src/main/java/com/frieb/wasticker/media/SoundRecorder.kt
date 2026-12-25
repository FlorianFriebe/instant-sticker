package com.frieb.wasticker.media

import android.content.Context
import android.media.MediaRecorder
import android.net.Uri
import android.os.Build
import java.io.File

/**
 * "Aufnahme" (#345): records the microphone (AAC, mono) into the cache,
 * at most [MAX_MS]; one recording at a time. The level feeds the wave.
 * Asking for level or time never waits for a microphone that is still opening or closing.
 */
object SoundRecorder {
  const val MAX_MS = 60_000

  private var recorder: MediaRecorder? = null
  private var file: File? = null

  /** When sound started to arrive; 0 while nothing records or the microphone is still opening. */
  @Volatile private var startedAt = 0L

  /** From the first call of [start] on, so the preview stays quiet while the microphone opens. */
  @Volatile private var busy = false

  @Synchronized
  fun start(context: Context) {
    cancel()
    busy = true
    val dir = File(context.cacheDir, "sticker_sounds").apply { mkdirs() }
    dir.listFiles()?.filter {
      it.name.startsWith("rec_")
    }?.sortedByDescending { it.lastModified() }?.drop(4)?.forEach { it.delete() }
    val out = File(dir, "rec_${System.currentTimeMillis()}.m4a")

    @Suppress("DEPRECATION")
    val r = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) MediaRecorder(context) else MediaRecorder()
    try {
      r.setAudioSource(MediaRecorder.AudioSource.MIC)
      r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
      r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
      r.setAudioChannels(1)
      r.setAudioSamplingRate(SoundMath.RATE)
      r.setAudioEncodingBitRate(96_000)
      r.setMaxDuration(MAX_MS)
      r.setOutputFile(out.path)
      r.prepare()
      r.start()
    } catch (e: Exception) {
      busy = false
      r.release()
      out.delete()
      throw e
    }
    recorder = r
    file = out
    startedAt = System.currentTimeMillis()
  }

  /** While the mic runs, the preview has to stay quiet or it lands in the recording. */
  fun isRecording(): Boolean = busy

  /** Level 0..1 of the last moment, for the wave; 0 when nothing records. */
  fun level(): Double {
    if (startedAt == 0L) return 0.0
    return synchronized(this) {
      val r = recorder ?: return 0.0
      runCatching { (r.maxAmplitude / 32767.0).coerceIn(0.0, 1.0) }.getOrDefault(0.0)
    }
  }

  /** Ms since the start; 0 when nothing records. */
  fun elapsedMs(): Long {
    val since = startedAt
    return if (since == 0L) 0 else System.currentTimeMillis() - since
  }

  /** Ends the recording; its file uri, or null when it was too short to keep. */
  @Synchronized
  fun stop(): String? {
    val r = recorder ?: return null
    val out = file
    startedAt = 0
    recorder = null
    file = null
    val ok = runCatching { r.stop() }.isSuccess
    r.release()
    busy = false
    if (!ok || out == null || !out.isFile || out.length() == 0L) {
      out?.delete()
      return null
    }
    return Uri.fromFile(out).toString()
  }

  /** Throws the recording away ("‹ Weg", leaving the editor). */
  @Synchronized
  fun cancel() {
    val r = recorder ?: return
    startedAt = 0
    recorder = null
    runCatching { r.stop() }
    r.release()
    file?.delete()
    file = null
    busy = false
  }
}
