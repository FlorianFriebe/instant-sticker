package com.frieb.wasticker.media

import android.content.Context
import android.media.MediaRecorder
import android.net.Uri
import android.os.Build
import java.io.File

/**
 * "Aufnahme" (#345): records the microphone (AAC, mono) into the cache while the mic button is
 * held, at most [MAX_MS]; one recording at a time. The level feeds the bouncing wave.
 */
object SoundRecorder {
  const val MAX_MS = 60_000

  private var recorder: MediaRecorder? = null
  private var file: File? = null
  private var startedAt = 0L

  @Synchronized
  fun start(context: Context) {
    cancel()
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
      r.release()
      out.delete()
      throw e
    }
    recorder = r
    file = out
    startedAt = System.currentTimeMillis()
  }

  /** While the mic runs, the preview has to stay quiet or it lands in the recording. */
  @Synchronized
  fun isRecording(): Boolean = recorder != null

  /** Level 0..1 of the last moment, for the wave; 0 when nothing records. */
  @Synchronized
  fun level(): Double {
    val r = recorder ?: return 0.0
    return runCatching { (r.maxAmplitude / 32767.0).coerceIn(0.0, 1.0) }.getOrDefault(0.0)
  }

  /** Ms since the start; 0 when nothing records. */
  @Synchronized
  fun elapsedMs(): Long = if (recorder == null) 0 else System.currentTimeMillis() - startedAt

  /** Ends the recording; its file uri, or null when it was too short to keep. */
  @Synchronized
  fun stop(): String? {
    val r = recorder ?: return null
    val out = file
    recorder = null
    file = null
    val ok = runCatching { r.stop() }.isSuccess
    r.release()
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
    recorder = null
    runCatching { r.stop() }
    r.release()
    file?.delete()
    file = null
  }
}
