/**
 * 100% native Android gallery grid: RecyclerView + RAM-first LruCache thumbnails +
 * focal-point scale-crossfade pinch zoom + long-press drag-select + month scrubber.
 */
package com.frieb.wasticker.gallery

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Rect
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.os.Process
import android.os.SystemClock
import android.provider.Settings
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewTreeObserver
import android.view.animation.DecelerateInterpolator
import android.widget.FrameLayout
import android.widget.ImageView
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import com.facebook.react.uimanager.util.ReactFindViewUtil
import com.frieb.wasticker.system.TouchCancels
import java.util.Calendar
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicInteger
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.roundToInt

/** Tapped tile bounds in window dp, matching React Native's `measureInWindow`. */
data class GalleryTileOrigin(
  val x: Float,
  val y: Float,
  val width: Float,
  val height: Float,
)

/** Callbacks emitted from [GalleryGridView] back to React Native via [NativeGalleryGridViewManager]. */
interface GalleryGridListener {
  fun onSelectMedia(
    item: GalleryItem,
    origin: GalleryTileOrigin? = null,
  )

  fun onSelectionChange(items: List<GalleryItem>)

  fun onColumnsChange(columns: Int)

  fun onStateChange(
    loading: Boolean,
    count: Int,
  )

  fun onRefreshRequested()
}

/**
 * Self-contained native photo/video/GIF gallery view designed for 120fps scrolling and zero
 * JS bridge traffic during scroll or thumbnail loading.
 */
class GalleryGridView(context: Context) : FrameLayout(context) {
  private val dp = context.resources.displayMetrics.density
  private val gapPx = (GalleryLayoutMath.TILE_GAP_DP * dp).roundToInt().coerceAtLeast(1)

  /** Gap between the filter row and the pictures (Space.md). */
  private val headGapPx = (12 * dp).roundToInt()
  private val edgeInsetPx = (GalleryLayoutMath.EDGE_INSET_DP * dp).roundToInt()
  private val touchSlop = ViewConfiguration.get(context).scaledTouchSlop.toFloat()
  private val mainHandler = Handler(Looper.getMainLooper())
  private val queryGen = AtomicInteger(0)
  private val nowYear = Calendar.getInstance().get(Calendar.YEAR)

  var listener: GalleryGridListener? = null

  private var palette = GalleryThemePalette()
  private var query = GalleryQuery()
  private var permissionGranted = false
  private var columns = 3
  private var minColumns = 2
  private var maxColumns = 6
  private var bottomInsetPx = 0
  private var topInsetPx = 0

  /** Part of the grid that lies under the app's header. */
  private var coveredTopPx = 0

  /** The filter row: a React Native view on top of the grid that has to scroll with the pictures. */
  private var headId: String? = null
  private var head: View? = null
  private var headPinnedPx = 0
  private val headPlace = GalleryHeadPlace()
  private var lastHeadFrameMs = 0L

  /** Zoomed out, the shrunken grid needs rows beyond its edges, or empty strips show there. */
  private var zoomRoom = false
  private val headSync =
    ViewTreeObserver.OnPreDrawListener {
      moveHead()
      true
    }
  private var hapticsEnabled = true
  private var lastScrollTopToken = 0
  private var lastRefreshToken = 0

  private var hasMore = false
  private var loadingPage = false
  private var initialLoading = false

  private val selectedIds = ArrayList<String>()
  private var draggingSelection = false
  private var dragAnchorIndex = -1
  private var dragLastIndex = -1
  private var dragAdding = true
  private var dragBaseIds: List<String> = emptyList()
  private var dragLastX = 0f
  private var dragLastY = 0f
  private var downX = 0f
  private var downY = 0f
  private var pressedTile: GalleryTileView? = null

  private var cancellingChildren = false

  /**
   * Android took the touch away, e.g. for the home gesture. Without this the edge scroll would go on
   * marking pictures although nobody touches the screen.
   */
  private val touchCancelled: () -> Unit = {
    val now = SystemClock.uptimeMillis()
    val cancel = MotionEvent.obtain(now, now, MotionEvent.ACTION_CANCEL, 0f, 0f, 0)
    dispatchTouchEvent(cancel)
    cancel.recycle()
  }

  private var pinching = false
  private var pinchScale = 1f
  private var pinchAnchorIndex = 0
  private var pinchAnchorFracY = 0.5f
  private var pinchFocalX = 0f
  private var pinchFocalY = 0f

  private val gridLayoutManager =
    object : GridLayoutManager(context, columns) {
      override fun calculateExtraLayoutSpace(
        state: RecyclerView.State,
        extraLayoutSpace: IntArray,
      ) {
        super.calculateExtraLayoutSpace(state, extraLayoutSpace)
        if (!zoomRoom) return
        val room = (this@GalleryGridView.height * ZOOM_ROOM).roundToInt()
        extraLayoutSpace[0] = max(extraLayoutSpace[0], room)
        extraLayoutSpace[1] = max(extraLayoutSpace[1], room)
      }
    }
  private val adapter = GalleryGridAdapter(::handleTileTap)

  private val recyclerView =
    RecyclerView(context).apply {
      layoutManager = gridLayoutManager
      adapter = this@GalleryGridView.adapter
      itemAnimator = null
      setHasFixedSize(true)
      setItemViewCacheSize(24)
      recycledViewPool.setMaxRecycledViews(0, 60)
      clipToPadding = false
      isVerticalScrollBarEnabled = false
      overScrollMode = OVER_SCROLL_ALWAYS
      addItemDecoration(GridGapDecoration())
      layoutParams = LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
    }

  /** Crossfade layer used briefly during focal-point column step transitions (zero layout jumps). */
  private val snapshotOverlay =
    ImageView(context).apply {
      scaleType = ImageView.ScaleType.MATRIX
      visibility = GONE
      isClickable = false
      isFocusable = false
      layoutParams = LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
    }

  /** Soft lower edge of the filter row while it stands over pictures that are scrolled further. */
  private val headFade =
    View(context).apply {
      alpha = 0f
      layoutParams = LayoutParams(LayoutParams.MATCH_PARENT, headGapPx)
    }

  private val swipeRefresh =
    SwipeRefreshLayout(context).apply {
      // The shrunken grid draws its extra rows beyond its own edges.
      clipChildren = false
      layoutParams = LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
      addView(recyclerView)
      setOnRefreshListener {
        listener?.onRefreshRequested()
        reloadFromStart(showSkeletonIfSlow = false, resetScroll = false)
      }
    }

  private var lastScrubRow = -1
  private var lastScrubIndex = -1
  private var lastScrubOffset = Int.MIN_VALUE
  private var lastScrubLabel = ""

  private val scrubber =
    GalleryMonthScrubberView(
      context = context,
      onScrubFraction = ::handleScrubFraction,
      onScrubStateChange = ::handleScrubStateChange,
    ).apply {
      layoutParams = LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
    }

  private val scaleDetector =
    ScaleGestureDetector(
      context,
      object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
        override fun onScaleBegin(detector: ScaleGestureDetector): Boolean {
          // Unmarking can empty the selection while the finger still drags.
          if (draggingSelection || selectedIds.isNotEmpty() || adapter.currentItems().isEmpty()) return false
          cancelPendingLongPress()
          clearPressedTile()
          cancelChildTouch(detector.focusX, detector.focusY)
          pinching = true
          pinchScale = 1f
          pinchFocalX = detector.focusX
          pinchFocalY = detector.focusY
          capturePinchAnchor(detector.focusX, detector.focusY)
          parent?.requestDisallowInterceptTouchEvent(true)
          swipeRefresh.isEnabled = false
          recyclerView.stopScroll()
          recyclerView.animate().cancel()
          recyclerView.pivotX = pinchFocalX
          recyclerView.pivotY = pinchFocalY
          headPlace.hold(coveredTopPx)
          return true
        }

        override fun onScale(detector: ScaleGestureDetector): Boolean {
          if (!pinching) return false
          pinchFocalX = detector.focusX
          pinchFocalY = detector.focusY
          pinchScale *= detector.scaleFactor
          val nextCols = GalleryLayoutMath.pinchStepTarget(columns, pinchScale, minColumns, maxColumns)
          if (nextCols != null) {
            applyColumnStep(nextCols, detector.focusX, detector.focusY)
            pinchScale = 1f
            return true
          }
          val visual =
            GalleryLayoutMath.clampVisualScale(
              pinchScale,
              canZoomIn = columns > minColumns,
              canZoomOut = columns < maxColumns,
            )
          recyclerView.pivotX = pinchFocalX
          recyclerView.pivotY = pinchFocalY
          recyclerView.scaleX = visual
          recyclerView.scaleY = visual
          if (visual < 1f && !zoomRoom) {
            zoomRoom = true
            recyclerView.requestLayout()
          }
          return true
        }

        override fun onScaleEnd(detector: ScaleGestureDetector) {
          if (!pinching) return
          pinching = false
          swipeRefresh.isEnabled = selectedIds.isEmpty()
          parent?.requestDisallowInterceptTouchEvent(false)
          val commitCols = GalleryLayoutMath.pinchStepTarget(columns, pinchScale, minColumns, maxColumns, 1.14f)
          if (commitCols != null) {
            applyColumnStep(commitCols, pinchFocalX, pinchFocalY)
          }
          pinchScale = 1f
          if (animationsEnabled()) {
            recyclerView
              .animate()
              .scaleX(1f)
              .scaleY(1f)
              .setDuration(160L)
              .setInterpolator(DecelerateInterpolator())
              .start()
          } else {
            recyclerView.scaleX = 1f
            recyclerView.scaleY = 1f
          }
        }
      },
    )

  /** Needed inside React Native Fabric so RecyclerView layout updates actually measure and draw. */
  private val measureAndLayout =
    Runnable {
      if (width > 0 && height > 0) {
        measure(
          MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
          MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY),
        )
        layout(left, top, right, bottom)
      }
    }

  private val delayedSkeleton =
    Runnable {
      if (initialLoading && adapter.currentItems().isEmpty()) {
        val tilePx = currentTileSizePx()
        val rows = GalleryLayoutMath.skeletonRowsFor(tilePx, gapPx, height.coerceAtLeast((600 * dp).toInt()))
        adapter.showSkeleton(rows * columns)
      }
    }

  private val longPressRunnable =
    Runnable {
      startDragSelection(downX, downY)
    }

  private val autoScrollRunnable =
    object : Runnable {
      override fun run() {
        if (!draggingSelection) return
        val seenHeight = (height - coveredTopPx).toFloat()
        val strength = GalleryLayoutMath.edgeScrollStrength(dragLastY - coveredTopPx, seenHeight, 64f * dp)
        if (strength != 0f) {
          val delta = (strength * abs(strength) * 18f * dp).roundToInt()
          if (delta != 0) {
            recyclerView.scrollBy(0, delta)
            updateDragSelectionAt(dragLastX, dragLastY)
          }
        }
        postOnAnimation(this)
      }
    }

  init {
    addView(swipeRefresh)
    addView(snapshotOverlay)
    addView(headFade)
    addView(scrubber)
    applyPadding()
    applyTheme(palette)
    updateAdapterGeometry()

    recyclerView.addOnScrollListener(
      object : RecyclerView.OnScrollListener() {
        override fun onScrolled(
          rv: RecyclerView,
          dx: Int,
          dy: Int,
        ) {
          if (!scrubber.isDragging()) {
            updateScrubber()
          }
          maybeLoadNextPage()
        }
      },
    )
  }

  override fun requestLayout() {
    super.requestLayout()
    removeCallbacks(measureAndLayout)
    post(measureAndLayout)
  }

  override fun onSizeChanged(
    w: Int,
    h: Int,
    oldw: Int,
    oldh: Int,
  ) {
    super.onSizeChanged(w, h, oldw, oldh)
    if (w > 0 && w != oldw) {
      updateAdapterGeometry()
      post(measureAndLayout)
    }
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    viewTreeObserver.addOnPreDrawListener(headSync)
    TouchCancels.add(touchCancelled)
  }

  override fun onDetachedFromWindow() {
    viewTreeObserver.removeOnPreDrawListener(headSync)
    TouchCancels.remove(touchCancelled)
    head = null
    rememberPlace()
    cancelPendingLongPress()
    stopDragSelection()
    removeCallbacks(delayedSkeleton)
    removeCallbacks(measureAndLayout)
    recyclerView.animate().cancel()
    snapshotOverlay.animate().cancel()
    snapshotOverlay.visibility = GONE
    snapshotOverlay.setImageDrawable(null)
    queryGen.incrementAndGet()
    super.onDetachedFromWindow()
  }

  override fun dispatchTouchEvent(ev: MotionEvent): Boolean {
    if (scrubber.isDragging()) {
      return scrubber.onTouchEvent(ev)
    }
    if (ev.pointerCount >= 2 || pinching) {
      cancelPendingLongPress()
      clearPressedTile()
      scaleDetector.onTouchEvent(ev)
      if (pinching) {
        if (ev.actionMasked == MotionEvent.ACTION_UP || ev.actionMasked == MotionEvent.ACTION_CANCEL) {
          pinching = false
          swipeRefresh.isEnabled = selectedIds.isEmpty()
          parent?.requestDisallowInterceptTouchEvent(false)
        }
        return true
      }
    }
    if (draggingSelection) {
      handleDragTouch(ev)
      return true
    }
    when (ev.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        zoomRoom = false
        headPlace.release()
        if (scrubber.onTouchEvent(ev)) return true
        downX = ev.x
        downY = ev.y
        highlightTileAt(ev.x, ev.y)
        if (adapter.currentItems().isNotEmpty()) {
          mainHandler.postDelayed(longPressRunnable, LONG_PRESS_MS)
        }
      }
      MotionEvent.ACTION_MOVE -> {
        val dx = abs(ev.x - downX)
        val dy = abs(ev.y - downY)
        if (hypot(dx.toDouble(), dy.toDouble()) > touchSlop || (dx > touchSlop * 0.45f && dx > dy)) {
          cancelPendingLongPress()
          clearPressedTile()
        }
      }
      MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
        cancelPendingLongPress()
        clearPressedTile()
      }
    }
    return super.dispatchTouchEvent(ev)
  }

  /**
   * A React Native gesture took the touch over: Gesture Handler then sends CANCEL only here, never
   * through [dispatchTouchEvent].
   */
  override fun onTouchEvent(event: MotionEvent): Boolean {
    if (event.actionMasked == MotionEvent.ACTION_CANCEL && !cancellingChildren) {
      if (pinching) scaleDetector.onTouchEvent(event)
      endTouch()
    }
    return super.onTouchEvent(event)
  }

  /** Safety net: nothing goes on marking while the app is in the background. */
  override fun onWindowVisibilityChanged(visibility: Int) {
    super.onWindowVisibilityChanged(visibility)
    if (visibility != VISIBLE) endTouch()
  }

  private fun endTouch() {
    cancelPendingLongPress()
    clearPressedTile()
    stopDragSelection()
  }

  // ---- Props from React Native ----

  fun setPermissionGranted(granted: Boolean) {
    if (permissionGranted == granted) return
    permissionGranted = granted
    if (granted) reloadFromStart(showSkeletonIfSlow = true)
  }

  fun setQueryProps(
    filter: String,
    sortAsc: Boolean,
    fromSec: Long,
    toSec: Long,
    fileNameQuery: String,
  ) {
    val next = GalleryQuery(filter, sortAsc, fromSec, toSec, fileNameQuery)
    if (next == query) return
    query = next
    if (permissionGranted) reloadFromStart(showSkeletonIfSlow = true)
  }

  fun setColumnRange(
    newCols: Int,
    newMin: Int,
    newMax: Int,
  ) {
    minColumns = newMin.coerceAtLeast(1)
    maxColumns = max(minColumns, newMax)
    val clamped = GalleryLayoutMath.clampColumns(newCols, minColumns, maxColumns)
    if (clamped != columns) {
      columns = clamped
      gridLayoutManager.spanCount = clamped
      updateAdapterGeometry()
      recyclerView.invalidateItemDecorations()
      post(measureAndLayout)
    }
  }

  fun setSelectedIds(ids: List<String>) {
    if (ids == selectedIds) return
    selectedIds.clear()
    selectedIds.addAll(ids)
    swipeRefresh.isEnabled = selectedIds.isEmpty() && !pinching
    adapter.updateSelection(selectedIds)
    updateScrubber()
  }

  fun setBottomInsetDp(dpValue: Float) {
    val px = (dpValue * dp).roundToInt().coerceAtLeast(0)
    if (px == bottomInsetPx) return
    bottomInsetPx = px
    applyPadding()
    scrubber.setBottomInsetPx(px)
  }

  fun setTopInsetDp(dpValue: Float) {
    val px = (dpValue * dp).roundToInt().coerceAtLeast(0)
    if (px == topInsetPx) return
    val stoodAtTop = adapter.currentItems().isNotEmpty() && scrolledPx() == 0
    topInsetPx = px
    applyPadding()
    scrubber.setTopInsetPx(px)
    if (stoodAtTop) gridLayoutManager.scrollToPositionWithOffset(0, 0)
  }

  fun setCoveredTopDp(dpValue: Float) {
    coveredTopPx = (dpValue * dp).roundToInt().coerceAtLeast(0)
    // The refresh circle comes out from under the header.
    val rest = coveredTopPx - swipeRefresh.progressCircleDiameter
    swipeRefresh.setProgressViewOffset(false, rest, coveredTopPx + (REFRESH_PULL_DP * dp).roundToInt())
  }

  /** Height of the filters at the lower end of the row lying on the grid; they stay in view while zooming. */
  fun setHeadPinnedDp(dpValue: Float) {
    headPinnedPx = (dpValue * dp).roundToInt().coerceAtLeast(0)
  }

  fun setHeadId(id: String?) {
    headId = id
    head = null
  }

  fun setThemePalette(next: GalleryThemePalette) {
    if (next == palette) return
    palette = next
    applyTheme(next)
    updateAdapterGeometry()
  }

  fun setHapticsEnabled(enabled: Boolean) {
    hapticsEnabled = enabled
  }

  fun setScrollTopToken(token: Int) {
    if (token == lastScrollTopToken) return
    lastScrollTopToken = token
    if (token <= 0) return
    headPlace.release()
    recyclerView.smoothScrollToPosition(0)
  }

  fun setRefreshToken(token: Int) {
    if (token == lastRefreshToken) return
    lastRefreshToken = token
    if (token > 0 && permissionGranted) reloadFromStart(showSkeletonIfSlow = false, resetScroll = false)
  }

  // ---- Place in the gallery across the editor ----

  private fun rememberPlace() {
    val index = gridLayoutManager.findFirstVisibleItemPosition()
    val item = adapter.itemAt(index) ?: return
    val row = gridLayoutManager.findViewByPosition(index) ?: return
    lastPlace =
      GalleryPlace(query, item.id, index, row.top - recyclerView.paddingTop, columns, adapter.currentItems().size)
  }

  // ---- MediaStore loading ----

  private fun reloadFromStart(
    showSkeletonIfSlow: Boolean,
    resetScroll: Boolean = true,
  ) {
    val gen = queryGen.incrementAndGet()
    val snapshotQuery = query
    // A new view (the editor was open in between) starts where the last one stood.
    val place = lastPlace?.takeIf { resetScroll && adapter.currentItems().isEmpty() && it.query == snapshotQuery }
    val pageLimit =
      if (resetScroll) {
        max(GalleryMediaStore.PAGE_SIZE, place?.loadedCount ?: 0)
      } else {
        max(GalleryMediaStore.PAGE_SIZE, adapter.currentItems().size)
      }
    loadingPage = true
    initialLoading = true
    hasMore = false
    removeCallbacks(delayedSkeleton)
    if (showSkeletonIfSlow && adapter.currentItems().isEmpty()) {
      postDelayed(delayedSkeleton, SKELETON_DELAY_MS)
    }
    listener?.onStateChange(loading = true, count = adapter.currentItems().size)

    queryExecutor.execute {
      val page = runCatching { GalleryMediaStore.queryPage(context, snapshotQuery, pageLimit, 0) }
        .getOrElse { GalleryPage(emptyList(), false) }
      mainHandler.post {
        if (gen != queryGen.get()) return@post
        removeCallbacks(delayedSkeleton)
        loadingPage = false
        initialLoading = false
        swipeRefresh.isRefreshing = false
        hasMore = page.hasMore
        adapter.setItems(page.items)
        if (resetScroll) {
          headPlace.release()
          val (index, offset) = place?.resolve(page.items.map { it.id }, columns) ?: (0 to 0)
          gridLayoutManager.scrollToPositionWithOffset(index, offset)
        }
        post(measureAndLayout)
        updateScrubber()
        listener?.onStateChange(loading = false, count = page.items.size)
      }
    }
  }

  private fun maybeLoadNextPage() {
    if (!permissionGranted || !hasMore || loadingPage) return
    val total = adapter.currentItems().size
    if (total <= 0) return
    val lastVisible = gridLayoutManager.findLastVisibleItemPosition()
    val prefetchThreshold = columns * 16
    if (lastVisible < total - prefetchThreshold) return

    val gen = queryGen.get()
    val snapshotQuery = query
    loadingPage = true
    queryExecutor.execute {
      val page =
        runCatching { GalleryMediaStore.queryPage(context, snapshotQuery, GalleryMediaStore.PAGE_SIZE, total) }
          .getOrElse { GalleryPage(emptyList(), false) }
      mainHandler.post {
        if (gen != queryGen.get()) return@post
        loadingPage = false
        hasMore = page.hasMore
        adapter.appendItems(page.items)
        post(measureAndLayout)
        updateScrubber()
      }
    }
  }

  // ---- Pinch zoom & column switching ----

  private fun capturePinchAnchor(
    fx: Float,
    fy: Float,
  ) {
    // The closest picture: between two of them there is only a gap, with an even number of columns right in the middle.
    val child =
      (0 until recyclerView.childCount).map(recyclerView::getChildAt).minByOrNull {
        val dx = fx - fx.coerceIn(it.left.toFloat(), it.right.toFloat())
        val dy = fy - fy.coerceIn(it.top.toFloat(), it.bottom.toFloat())
        hypot(dx, dy)
      }
    if (child != null) {
      val pos = recyclerView.getChildAdapterPosition(child)
      if (pos != RecyclerView.NO_POSITION) {
        pinchAnchorIndex = pos
        val h = max(1, child.height)
        pinchAnchorFracY = ((fy - child.top) / h).coerceIn(0f, 1f)
        return
      }
    }
    pinchAnchorIndex = gridLayoutManager.findFirstVisibleItemPosition().coerceAtLeast(0)
    pinchAnchorFracY = 0.5f
  }

  private fun applyColumnStep(
    nextCols: Int,
    focalX: Float,
    focalY: Float,
  ) {
    val oldTilePx = currentTileSizePx()
    captureSnapshotOverlay()
    columns = nextCols
    gridLayoutManager.spanCount = nextCols
    zoomRoom = true
    val newTilePx = currentTileSizePx()
    updateAdapterGeometry()
    recyclerView.invalidateItemDecorations()

    val (rowStart, offset) =
      GalleryLayoutMath.anchorScrollOffset(
        anchorIndex = pinchAnchorIndex,
        columns = nextCols,
        tileSizePx = newTilePx,
        gapPx = gapPx,
        topPaddingPx = recyclerView.paddingTop,
        focalY = focalY,
        anchorFracY = pinchAnchorFracY,
      )
    gridLayoutManager.scrollToPositionWithOffset(rowStart, offset)
    // Right now, not posted: the next frame would show the old rows at the new scale.
    measureAndLayout.run()

    val startScale = if (newTilePx > 0) (oldTilePx.toFloat() / newTilePx.toFloat()).coerceIn(0.75f, 1.35f) else 1f
    recyclerView.pivotX = focalX
    recyclerView.pivotY = focalY
    if (animationsEnabled()) {
      recyclerView.scaleX = startScale
      recyclerView.scaleY = startScale
      recyclerView
        .animate()
        .scaleX(1f)
        .scaleY(1f)
        .setDuration(150L)
        .setInterpolator(DecelerateInterpolator())
        .start()
      snapshotOverlay
        .animate()
        .alpha(0f)
        .setDuration(140L)
        .withEndAction {
          snapshotOverlay.visibility = GONE
          snapshotOverlay.setImageDrawable(null)
        }.start()
    } else {
      recyclerView.scaleX = 1f
      recyclerView.scaleY = 1f
      snapshotOverlay.visibility = GONE
      snapshotOverlay.setImageDrawable(null)
    }

    fireHaptic(HapticFeedbackConstants.CLOCK_TICK)
    listener?.onColumnsChange(nextCols)
  }

  private fun captureSnapshotOverlay() {
    if (!animationsEnabled() || recyclerView.width <= 0 || recyclerView.height <= 0) return
    runCatching {
      val bmp = Bitmap.createBitmap(recyclerView.width, recyclerView.height, Bitmap.Config.RGB_565)
      val canvas = Canvas(bmp)
      canvas.drawColor(palette.bg)
      recyclerView.draw(canvas)
      snapshotOverlay.animate().cancel()
      snapshotOverlay.setImageBitmap(bmp)
      snapshotOverlay.alpha = 1f
      snapshotOverlay.visibility = VISIBLE
    }
  }

  // ---- Tap & long-press drag selection ----

  private fun handleTileTap(
    item: GalleryItem,
    @Suppress("UNUSED_PARAMETER") position: Int,
    view: View,
  ) {
    if (selectedIds.isNotEmpty()) {
      if (selectedIds.contains(item.id)) {
        selectedIds.remove(item.id)
      } else {
        selectedIds.add(item.id)
      }
      swipeRefresh.isEnabled = selectedIds.isEmpty()
      adapter.updateSelection(selectedIds)
      updateScrubber()
      emitSelection()
      return
    }
    listener?.onSelectMedia(item, tileOriginDp(view))
  }

  private fun tileOriginDp(view: View): GalleryTileOrigin? {
    if (view.width <= 0 || view.height <= 0 || dp <= 0f) return null
    val loc = IntArray(2)
    view.getLocationInWindow(loc)
    return GalleryTileOrigin(
      x = loc[0] / dp,
      y = loc[1] / dp,
      width = view.width / dp,
      height = view.height / dp,
    )
  }

  private fun startDragSelection(
    x: Float,
    y: Float,
  ) {
    val child = recyclerView.findChildViewUnder(x, y) ?: return
    val pos = recyclerView.getChildAdapterPosition(child)
    val item = adapter.itemAt(pos) ?: return
    draggingSelection = true
    dragAnchorIndex = pos
    dragLastIndex = pos
    dragBaseIds = ArrayList(selectedIds)
    dragAdding = !selectedIds.contains(item.id)
    dragLastX = x
    dragLastY = y
    parent?.requestDisallowInterceptTouchEvent(true)
    swipeRefresh.isEnabled = false
    clearPressedTile()
    cancelChildTouch(x, y)
    fireHaptic(HapticFeedbackConstants.LONG_PRESS)
    applyDragRange(pos)
    postOnAnimation(autoScrollRunnable)
  }

  private fun handleDragTouch(ev: MotionEvent) {
    when (ev.actionMasked) {
      MotionEvent.ACTION_MOVE -> {
        dragLastX = ev.x
        dragLastY = ev.y
        updateDragSelectionAt(ev.x, ev.y)
      }
      MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
        stopDragSelection()
      }
    }
  }

  private fun updateDragSelectionAt(
    x: Float,
    y: Float,
  ) {
    val child = recyclerView.findChildViewUnder(x, y) ?: return
    val pos = recyclerView.getChildAdapterPosition(child)
    if (pos == RecyclerView.NO_POSITION || pos == dragLastIndex) return
    dragLastIndex = pos
    applyDragRange(pos)
  }

  private fun applyDragRange(targetPos: Int) {
    val next =
      GalleryLayoutMath.dragSelection(
        base = dragBaseIds,
        allIds = adapter.currentIds(),
        anchor = dragAnchorIndex,
        target = targetPos,
        adding = dragAdding,
      )
    if (next.size != selectedIds.size) {
      fireHaptic(HapticFeedbackConstants.CLOCK_TICK)
    }
    selectedIds.clear()
    selectedIds.addAll(next)
    adapter.updateSelection(selectedIds)
    emitSelection()
  }

  private fun stopDragSelection() {
    if (!draggingSelection) return
    draggingSelection = false
    removeCallbacks(autoScrollRunnable)
    swipeRefresh.isEnabled = selectedIds.isEmpty()
    parent?.requestDisallowInterceptTouchEvent(false)
    updateScrubber()
  }

  private fun emitSelection() {
    val byId = adapter.currentItems().associateBy { it.id }
    val picked = selectedIds.mapNotNull { byId[it] }
    listener?.onSelectionChange(picked)
  }

  // ---- Visual helpers ----

  private fun currentTileSizePx(): Int {
    val w = if (width > 0) width else resources.displayMetrics.widthPixels
    return GalleryLayoutMath.tileSizePx(w, columns, edgeInsetPx, gapPx)
  }

  private fun updateAdapterGeometry() {
    val tilePx = currentTileSizePx()
    val radiusPx = GalleryLayoutMath.cornerRadiusDp(columns) * dp
    adapter.updateGeometry(tilePx, radiusPx, palette)
  }

  private fun applyPadding() {
    val topPad = topInsetPx + headGapPx
    val bottomPad = bottomInsetPx + (12 * dp).roundToInt()
    recyclerView.setPadding(edgeInsetPx, topPad, edgeInsetPx, bottomPad)
  }

  /** How far the pictures are scrolled away from the very top. */
  private fun scrolledPx(): Int {
    val first = gridLayoutManager.findFirstVisibleItemPosition()
    val tile = gridLayoutManager.findViewByPosition(first) ?: return 0
    return GalleryLayoutMath.scrolledPx(
      firstIndex = first,
      firstTopPx = gridLayoutManager.getDecoratedTop(tile),
      columns = columns,
      rowPx = currentTileSizePx() + gapPx,
      topPaddingPx = recyclerView.paddingTop,
    )
  }

  /**
   * Right before every frame: the filter row stands exactly where the pictures have scrolled it to, or keeps
   * its place while two fingers zoom ([GalleryHeadPlace]).
   */
  private fun moveHead() {
    val id = headId ?: return
    val row = head?.takeIf { it.isAttachedToWindow } ?: ReactFindViewUtil.findView(rootView, id)?.also { head = it }
    if (row == null) return
    val now = SystemClock.uptimeMillis()
    val elapsed = (now - lastHeadFrameMs).coerceIn(1L, 32L)
    lastHeadFrameMs = now
    val scrolled = scrolledPx()
    val openShift = (row.height - headPinnedPx - coveredTopPx - headGapPx).coerceAtLeast(0)
    val shift = headPlace.update(scrolled, row.height, openShift, elapsed, animationsEnabled())
    if (headPlace.gliding) postInvalidateOnAnimation()
    if (row.translationY != -shift) row.translationY = -shift

    val lift =
      GalleryLayoutMath.shrunkTopLift(
        firstTopPx = (recyclerView.paddingTop - scrolled).toFloat(),
        wantedTopPx = recyclerView.paddingTop - shift,
        pivotPx = recyclerView.pivotY,
        scale = recyclerView.scaleY,
      )
    if (recyclerView.translationY != -lift) recyclerView.translationY = -lift

    val fade = if (shift < row.height) ((scrolled - shift) / headGapPx).coerceIn(0f, 1f) else 0f
    if (headFade.alpha != fade) headFade.alpha = fade
    headFade.translationY = row.height - shift
  }

  private fun applyTheme(theme: GalleryThemePalette) {
    setBackgroundColor(theme.bg)
    headFade.background =
      GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(theme.bg, theme.bg and 0x00FFFFFF))
    swipeRefresh.setColorSchemeColors(theme.accent)
    swipeRefresh.setProgressBackgroundColorSchemeColor(theme.card)
    scrubber.applyTheme(theme)
  }

  private fun handleScrubStateChange(active: Boolean) {
    if (active) {
      recyclerView.stopScroll()
      swipeRefresh.isEnabled = false
      lastScrubRow = -1
      lastScrubIndex = -1
      lastScrubOffset = Int.MIN_VALUE
      lastScrubLabel = ""
      fireHaptic(HapticFeedbackConstants.CLOCK_TICK)
    } else {
      swipeRefresh.isEnabled = selectedIds.isEmpty() && !pinching
      maybeLoadNextPage()
    }
  }

  private fun handleScrubFraction(fraction: Float): String {
    val count = adapter.currentItems().size
    if (count <= 0) return ""
    val clamped = fraction.coerceIn(0f, 1f)
    val cols = max(1, columns)
    val totalRows = (count + cols - 1) / cols
    val pitch = max(1, currentTileSizePx() + gapPx)
    val viewportHeight = recyclerView.height
    val contentHeight = recyclerView.paddingTop + totalRows * pitch - gapPx + recyclerView.paddingBottom
    val maxScrollPx = (contentHeight - viewportHeight).coerceAtLeast(0)
    val targetScrollY = (clamped * maxScrollPx).roundToInt()
    val targetRow = (targetScrollY / pitch).coerceIn(0, (totalRows - 1).coerceAtLeast(0))
    val targetIndex = (targetRow * cols).coerceIn(0, count - 1)
    val rowOffset = -(targetScrollY - targetRow * pitch)

    val currentScrollY = recyclerView.computeVerticalScrollOffset()
    val delta = targetScrollY - currentScrollY
    if (viewportHeight > 0 && abs(delta) <= viewportHeight * 2) {
      if (delta != 0) {
        recyclerView.scrollBy(0, delta)
      }
      lastScrubIndex = targetIndex
      lastScrubOffset = rowOffset
    } else if (targetIndex != lastScrubIndex || rowOffset != lastScrubOffset) {
      lastScrubIndex = targetIndex
      lastScrubOffset = rowOffset
      gridLayoutManager.scrollToPositionWithOffset(targetIndex, rowOffset)
    }

    if (targetRow != lastScrubRow) {
      lastScrubRow = targetRow
      val item = adapter.itemAt(targetIndex)
      lastScrubLabel = if (item != null) GalleryLayoutMath.monthLabel(item.dateAddedSec, nowYear) else ""
    }
    return lastScrubLabel
  }

  private fun updateScrubber() {
    val range = recyclerView.computeVerticalScrollRange()
    val extent = recyclerView.computeVerticalScrollExtent()
    val offset = recyclerView.computeVerticalScrollOffset()
    val maxScroll = (range - extent).coerceAtLeast(0)
    val show = selectedIds.isEmpty() && !pinching && extent > 0 && range > extent * 2.5f
    val frac = if (maxScroll > 0) offset.toFloat() / maxScroll.toFloat() else 0f
    scrubber.updateScroll(frac, show)
  }

  private fun highlightTileAt(
    x: Float,
    y: Float,
  ) {
    clearPressedTile()
    val tile = recyclerView.findChildViewUnder(x, y) as? GalleryTileView ?: return
    pressedTile = tile
    tile.setPressedVisual(true)
  }

  private fun clearPressedTile() {
    pressedTile?.setPressedVisual(false)
    pressedTile = null
  }

  private fun cancelPendingLongPress() {
    mainHandler.removeCallbacks(longPressRunnable)
  }

  private fun cancelChildTouch(
    x: Float,
    y: Float,
  ) {
    val now = SystemClock.uptimeMillis()
    val cancel = MotionEvent.obtain(now, now, MotionEvent.ACTION_CANCEL, x, y, 0)
    // Meant for the pictures below; the grid's own touch goes on.
    cancellingChildren = true
    super.dispatchTouchEvent(cancel)
    cancellingChildren = false
    cancel.recycle()
  }

  private fun fireHaptic(constant: Int) {
    if (hapticsEnabled) performHapticFeedback(constant)
  }

  private fun animationsEnabled(): Boolean {
    val scale =
      runCatching {
        Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f)
      }.getOrDefault(1f)
    return scale > 0f
  }

  private inner class GridGapDecoration : RecyclerView.ItemDecoration() {
    override fun getItemOffsets(
      outRect: Rect,
      view: View,
      parent: RecyclerView,
      state: RecyclerView.State,
    ) {
      val pos = parent.getChildAdapterPosition(view)
      if (pos == RecyclerView.NO_POSITION) return
      val col = pos % columns
      val (leftInset, rightInset) = GalleryLayoutMath.columnHorizontalInsets(col, columns, gapPx)
      outRect.left = leftInset
      outRect.right = rightInset
      outRect.bottom = gapPx
    }
  }

  companion object {
    /** Extra rows above and below while zoomed out, as a share of the grid height. */
    private const val ZOOM_ROOM = 0.25f

    private const val LONG_PRESS_MS = 400L
    private const val SKELETON_DELAY_MS = 45L

    /** How far below the header the refresh circle rests while loading. */
    private const val REFRESH_PULL_DP = 24

    /** Where the last gallery view stood when it left the screen; only touched on the main thread. */
    private var lastPlace: GalleryPlace? = null

    private val queryExecutor =
      Executors.newSingleThreadExecutor { runnable ->
        Thread(
          {
            runCatching { Process.setThreadPriority(Process.THREAD_PRIORITY_BACKGROUND) }
            runnable.run()
          },
          "gallery-mediastore",
        ).apply { isDaemon = true }
      }
  }
}
