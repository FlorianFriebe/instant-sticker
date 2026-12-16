package com.frieb.wasticker.bridge

import android.app.Activity
import android.content.ClipData
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Point
import android.graphics.RectF
import android.view.DragEvent
import android.view.View
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.UIManagerHelper
import com.frieb.wasticker.R
import com.frieb.wasticker.packs.StickerPackStore
import com.frieb.wasticker.packs.StickerShare
import java.io.File
import java.util.concurrent.Executor
import kotlin.math.min
import kotlin.math.roundToInt

/** Starts an Android global drag with a read-only copy of the exact sticker WebP. */
internal object StickerDragOut {
  internal const val MIME = "image/webp"
  internal const val FLAGS = View.DRAG_FLAG_GLOBAL or View.DRAG_FLAG_GLOBAL_URI_READ
  internal val localState = Any()

  fun start(
    context: ReactApplicationContext,
    activity: Activity?,
    worker: Executor,
    tag: Int,
    packId: String,
    fileName: String,
    multiWindowOnly: Boolean,
    promise: Promise,
  ) {
    if (activity == null || (multiWindowOnly && !activity.isInMultiWindowMode)) {
      promise.resolve(false)
      return
    }
    worker.execute {
      try {
        val file = stagedFile(context, packId, fileName)
        if (file == null) {
          promise.resolve(false)
          return@execute
        }
        val uri = FileProvider.getUriForFile(context, StickerShare.authority(context), file)
        val data = ClipData("Sticker", arrayOf(MIME), ClipData.Item(uri))
        val bitmap = BitmapFactory.decodeFile(file.path)
        activity.runOnUiThread {
          val view = runCatching { UIManagerHelper.getUIManagerForReactTag(context, tag)?.resolveView(tag) }.getOrNull()
          if (view == null || !view.isAttachedToWindow || (multiWindowOnly && !activity.isInMultiWindowMode)) {
            bitmap?.recycle()
            promise.resolve(false)
          } else {
            startOnView(view, data, bitmap, promise)
          }
        }
      } catch (e: Exception) {
        promise.reject("DRAG_STICKER_FAILED", e.message, e)
      }
    }
  }

  internal fun stagedFile(context: Context, packId: String, fileName: String): File? = synchronized(StickerPackStore) {
    val pack = StickerPackStore.loadPacks(context).firstOrNull { it.identifier == packId } ?: return@synchronized null
    if (fileName != File(fileName).name || pack.stickers.none { !it.isPlaceholder && it.fileName == fileName }) {
      return@synchronized null
    }
    val source = File(StickerPackStore.packDir(context, packId), fileName)
    if (!source.isFile) return@synchronized null
    source.copyTo(File(StickerShare.freshShareDir(context), "Sticker.webp"))
  }

  private fun startOnView(view: View, data: ClipData, bitmap: Bitmap?, promise: Promise) {
    var ended = false
    val drag = object : View.OnDragListener, View.OnAttachStateChangeListener {
      fun end(started: Boolean) {
        if (ended) return
        ended = true
        view.setOnDragListener(null)
        view.removeOnAttachStateChangeListener(this)
        promise.resolve(started)
      }

      override fun onViewAttachedToWindow(v: View) = Unit

      override fun onViewDetachedFromWindow(v: View) = end(true)

      override fun onDrag(v: View, event: DragEvent): Boolean = when (event.action) {
        DragEvent.ACTION_DRAG_STARTED -> event.localState === localState
        DragEvent.ACTION_DRAG_ENDED -> {
          end(true)
          true
        }
        DragEvent.ACTION_DROP -> false
        else -> true
      }
    }
    view.addOnAttachStateChangeListener(drag)
    view.setOnDragListener(drag)
    val started = try {
      val shadow = if (bitmap == null) View.DragShadowBuilder(view) else StickerShadow(view, bitmap)
      view.startDragAndDrop(data, shadow, localState, FLAGS)
    } catch (_: RuntimeException) {
      false
    } finally {
      // Android has already drawn the shadow into its own surface before returning.
      bitmap?.recycle()
    }
    if (!started) drag.end(false)
  }
}

/** Rounded sticker and an insertion badge, rendered once by Android when the drag starts. */
private class StickerShadow(view: View, private val bitmap: Bitmap) : View.DragShadowBuilder(view) {
  private val density = view.resources.displayMetrics.density
  private val sticker = 110f * density
  private val margin = 12f * density
  private val radius = 18f * density
  private val badge = 13f * density
  private val box = RectF(margin, margin, margin + sticker, margin + sticker)
  private val orange = view.context.getColor(R.color.colorPrimary)
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)

  override fun onProvideShadowMetrics(size: Point, touch: Point) {
    val edge = (sticker + margin * 2).roundToInt()
    size.set(edge, edge)
    touch.set(edge / 2, edge / 2)
  }

  override fun onDrawShadow(canvas: Canvas) {
    paint.color = Color.TRANSPARENT
    paint.setShadowLayer(8f * density, 0f, 4f * density, 0x66000000)
    canvas.drawRoundRect(box, radius, radius, paint)
    paint.clearShadowLayer()

    val scale = min(sticker / bitmap.width, sticker / bitmap.height)
    val w = bitmap.width * scale
    val h = bitmap.height * scale
    val image = RectF(box.centerX() - w / 2, box.centerY() - h / 2, box.centerX() + w / 2, box.centerY() + h / 2)
    val round = Path().apply { addRoundRect(box, radius, radius, Path.Direction.CW) }
    val saved = canvas.save()
    canvas.clipPath(round)
    paint.color = Color.WHITE
    canvas.drawBitmap(bitmap, null, image, paint)
    canvas.restoreToCount(saved)

    val x = box.right - 2f * density
    val y = box.top + 2f * density
    paint.color = orange
    canvas.drawCircle(x, y, badge, paint)
    paint.color = Color.WHITE
    paint.strokeWidth = 2f * density
    paint.strokeCap = Paint.Cap.ROUND
    val arm = 5f * density
    canvas.drawLine(x - arm, y, x + arm, y, paint)
    canvas.drawLine(x, y - arm, x, y + arm, paint)
  }
}
