package com.frieb.wasticker.packs

import android.graphics.Bitmap
import android.graphics.Color
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMetadataRetriever
import android.media.MediaPlayer
import android.net.Uri
import androidx.test.platform.app.InstrumentationRegistry
import com.frieb.wasticker.media.SoundCodec
import com.frieb.wasticker.media.SoundMath
import com.frieb.wasticker.media.StickerAacRemux
import com.frieb.wasticker.render.WebpAnimMuxer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.PI
import kotlin.math.sin

/** Exercises actual Android H.264 and AAC codecs with static and animated stickers. */
class StickerVideoShareDeviceTest {
  @Test
  fun staticStickerExportsPictureAndSound() {
    checkExport(webp(Color.RED), false)
  }

  @Test
  fun animatedStickerRepeatsWhileSoundPlays() {
    val frames = listOf(Color.RED, Color.BLUE).map {
      WebpAnimMuxer.extractFrameSubChunks(webp(it), 500)
    }
    checkExport(WebpAnimMuxer.muxAnimatedWebp(frames), true)
  }

  private fun webp(color: Int): ByteArray {
    val image = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888)
    try {
      image.eraseColor(color)
      return ByteArrayOutputStream().also {
        check(image.compress(Bitmap.CompressFormat.WEBP_LOSSLESS, 100, it))
      }.toByteArray()
    } finally {
      image.recycle()
    }
  }

  private fun checkExport(bytes: ByteArray, animated: Boolean) {
    val context = InstrumentationRegistry.getInstrumentation().targetContext
    val dir = File(context.cacheDir, "device-video-test").apply { mkdirs() }
    try {
      val sticker = File(dir, "sticker.webp").apply { writeBytes(bytes) }
      val pcm = FloatArray(SoundMath.RATE * 2) { i ->
        (0.25 * sin(2 * PI * 440 * i / SoundMath.RATE)).toFloat()
      }
      val sound = File(dir, "sound.m4a").apply { writeBytes(SoundCodec.encodeAacForShare(pcm, dir)) }
      val normalized = checkNotNull(StickerAacRemux.normalize(sound.readBytes()))
      val fixed = File(dir, "normalized.m4a").apply { writeBytes(normalized) }
      assertTrue(StickerSoundRules.check("normalized.m4a", normalized) is StickerSoundRules.Check.Ok)
      val fixedPcm = checkNotNull(SoundCodec.decode(context, Uri.fromFile(fixed)))
      assertTrue(SoundMath.durationMs(fixedPcm.size, SoundMath.RATE) in 1900..2100)
      assertTrue(SoundMath.rmsDb(fixedPcm) > -25)
      val testSeconds = if (animated) 10 else 6
      val longPcm = FloatArray(SoundMath.RATE * testSeconds) { pcm[it % pcm.size] }
      val stickerTone = SoundCodec.encodeForSticker(longPcm, dir)
      assertEquals("m4a", stickerTone.extension)
      assertTrue(StickerSoundRules.check("tone.m4a", stickerTone.bytes) is StickerSoundRules.Check.Ok)
      assertTrue(stickerTone.durationMs in (testSeconds * 1000L - 150)..testSeconds * 1000L)
      val video = File(dir, "sticker.mp4")
      StickerVideoShare.export(context, sticker, sound, 2000, Color.WHITE, video)
      val extractor = MediaExtractor()
      try {
        extractor.setDataSource(video.path)
        val formats = (0 until extractor.trackCount).map { extractor.getTrackFormat(it) }
        val picture = formats.single { it.getString(MediaFormat.KEY_MIME) == MediaFormat.MIMETYPE_VIDEO_AVC }
        assertEquals(512, picture.getInteger(MediaFormat.KEY_WIDTH))
        assertEquals(512, picture.getInteger(MediaFormat.KEY_HEIGHT))
        assertTrue(picture.getLong(MediaFormat.KEY_DURATION) >= 1_950_000L)
        assertTrue(formats.any { it.getString(MediaFormat.KEY_MIME) == MediaFormat.MIMETYPE_AUDIO_AAC })
      } finally {
        extractor.release()
      }
      val decodedSound = checkNotNull(SoundCodec.decode(context, Uri.fromFile(video)))
      assertTrue(SoundMath.durationMs(decodedSound.size, SoundMath.RATE) >= 1900)
      assertTrue(SoundMath.rmsDb(decodedSound) > -25)
      // Android's normal player must also accept the multiplexed file and reach completion.
      val finished = CountDownLatch(1)
      val playbackError = AtomicBoolean(false)
      val player = MediaPlayer()
      try {
        player.setDataSource(video.path)
        player.setOnErrorListener { _, _, _ ->
          playbackError.set(true)
          finished.countDown()
          true
        }
        player.setOnCompletionListener { finished.countDown() }
        player.prepare()
        assertTrue(player.duration >= 1900)
        player.start()
        assertTrue("MP4 playback did not finish", finished.await(10, TimeUnit.SECONDS))
        assertTrue("MP4 playback reported an error", !playbackError.get())
      } finally {
        player.release()
      }
      val retriever = MediaMetadataRetriever()
      try {
        retriever.setDataSource(video.path)
        val times = if (animated) listOf(200_000L, 700_000L, 1_200_000L) else listOf(200_000L, 1_200_000L)
        for ((index, time) in times.withIndex()) {
          val frame = checkNotNull(retriever.getFrameAtTime(time, MediaMetadataRetriever.OPTION_CLOSEST))
          try {
            val center = frame.getPixel(frame.width / 2, frame.height / 2)
            val blue = animated && index == 1
            assertTrue(if (blue) Color.blue(center) > 180 else Color.red(center) > 180)
          } finally {
            frame.recycle()
          }
        }
      } finally {
        retriever.release()
      }
    } finally {
      dir.deleteRecursively()
    }
  }
}
