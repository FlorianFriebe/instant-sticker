/** The calls to ML Kit Subject Segmentation; used only inside the helper process. */
package com.frieb.wasticker.media

import android.content.Context
import android.graphics.Bitmap
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.common.MlKit
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.segmentation.subject.SubjectSegmentation
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenter
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenterOptions
import java.util.concurrent.TimeUnit

/** Keeps one recognition open and uses it again, instead of building and tearing it down for every picture. */
class SubjectRecognizer(context: Context) {
  private var open: Pair<Boolean, SubjectSegmenter>? = null

  init {
    // ML Kit starts itself only in the app's main process.
    runCatching { MlKit.initialize(context) }
  }

  /** What is in [input], which is freed afterwards. Throws when ML Kit is missing, still loading or too slow. */
  @Synchronized
  fun find(input: Bitmap, each: Boolean, timeoutS: Long): SubjectsFound {
    try {
      val task = segmenter(each).process(InputImage.fromBitmap(input, 0))
      val found = try {
        Tasks.await(task, timeoutS, TimeUnit.SECONDS)
      } finally {
        // After a timeout native code still reads the picture: leave it to the garbage collector.
        if (task.isComplete) input.recycle()
      }
      val subjects = if (!each) {
        emptyList()
      } else {
        found.subjects.mapNotNull { s -> s.bitmap?.let { SubjectParts.Part(s.startX, s.startY, it) } }
      }
      return SubjectsFound(found.foregroundBitmap, subjects)
    } catch (e: Exception) {
      close()
      throw e
    }
  }

  private fun segmenter(each: Boolean): SubjectSegmenter {
    open?.let { (forEach, segmenter) -> if (forEach == each) return segmenter }
    close()
    val options = SubjectSegmenterOptions.Builder().enableForegroundBitmap()
    if (each) {
      options.enableMultipleSubjects(
        SubjectSegmenterOptions.SubjectResultOptions.Builder().enableSubjectBitmap().build()
      )
    }
    return SubjectSegmentation.getClient(options.build()).also { open = each to it }
  }

  private fun close() {
    runCatching { open?.second?.close() }
    open = null
  }
}
