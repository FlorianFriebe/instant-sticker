/** RecyclerView adapter for the native gallery grid with stable IDs, skeleton mode, and selection payloads. */
package com.frieb.wasticker.gallery

import android.view.View
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView

/** Drives [GalleryTileView] cells with zero JS involvement during scroll or thumbnail arrival. */
class GalleryGridAdapter(
  private val onTap: (GalleryItem, Int, View) -> Unit,
) : RecyclerView.Adapter<GalleryGridAdapter.Holder>() {
  class Holder(val tile: GalleryTileView) : RecyclerView.ViewHolder(tile)

  private val items = ArrayList<GalleryItem>()
  private val idSet = HashSet<String>()
  private val pickedNumbers = HashMap<String, Int>()

  private var skeletonCount = 0
  private var tileSizePx = 120
  private var cornerRadiusPx = 6f
  private var thumbBucketPx = 224
  private var palette = GalleryThemePalette()

  init {
    setHasStableIds(true)
  }

  fun currentItems(): List<GalleryItem> = items

  fun currentIds(): List<String> = items.map { it.id }

  fun itemAt(position: Int): GalleryItem? =
    if (skeletonCount == 0 && position in items.indices) items[position] else null

  fun updateGeometry(
    newTileSizePx: Int,
    newCornerRadiusPx: Float,
    newPalette: GalleryThemePalette,
  ) {
    val changed = tileSizePx != newTileSizePx || cornerRadiusPx != newCornerRadiusPx || palette != newPalette
    tileSizePx = newTileSizePx
    cornerRadiusPx = newCornerRadiusPx
    thumbBucketPx = GalleryLayoutMath.thumbBucketPx(newTileSizePx)
    palette = newPalette
    if (changed && itemCount > 0) notifyItemRangeChanged(0, itemCount)
  }

  fun showSkeleton(count: Int) {
    if (items.isNotEmpty()) return
    skeletonCount = count
    notifyDataSetChanged()
  }

  fun setItems(newItems: List<GalleryItem>) {
    skeletonCount = 0
    items.clear()
    idSet.clear()
    for (item in newItems) {
      if (idSet.add(item.id)) items.add(item)
    }
    notifyDataSetChanged()
  }

  fun appendItems(more: List<GalleryItem>) {
    val start = items.size
    var added = 0
    for (item in more) {
      if (idSet.add(item.id)) {
        items.add(item)
        added++
      }
    }
    if (added > 0) notifyItemRangeInserted(start, added)
  }

  fun updateSelection(selectedIds: List<String>) {
    val oldMap = HashMap(pickedNumbers)
    pickedNumbers.clear()
    selectedIds.forEachIndexed { idx, id -> pickedNumbers[id] = idx + 1 }
    if (skeletonCount > 0) return
    for (i in items.indices) {
      val id = items[i].id
      if (oldMap[id] != pickedNumbers[id]) {
        notifyItemChanged(i, PAYLOAD_SELECTION)
      }
    }
  }

  override fun getItemCount(): Int = if (skeletonCount > 0) skeletonCount else items.size

  override fun getItemId(position: Int): Long =
    if (skeletonCount > 0) -(position.toLong() + 1L) else GalleryLayoutMath.stableId(items[position].id)

  override fun onCreateViewHolder(
    parent: ViewGroup,
    viewType: Int,
  ): Holder {
    val tile = GalleryTileView(parent.context)
    tile.applyGeometryAndTheme(tileSizePx, cornerRadiusPx, palette)
    return Holder(tile)
  }

  override fun onBindViewHolder(
    holder: Holder,
    position: Int,
  ) {
    holder.tile.applyGeometryAndTheme(tileSizePx, cornerRadiusPx, palette)
    if (skeletonCount > 0) {
      holder.tile.bindSkeleton()
      holder.tile.setOnClickListener(null)
      return
    }
    val item = items[position]
    holder.tile.bindItem(item, thumbBucketPx, pickedNumbers[item.id])
    holder.tile.setOnClickListener { view ->
      val pos = holder.bindingAdapterPosition
      val bound = itemAt(pos) ?: return@setOnClickListener
      onTap(bound, pos, view)
    }
  }

  override fun onBindViewHolder(
    holder: Holder,
    position: Int,
    payloads: MutableList<Any>,
  ) {
    if (payloads.contains(PAYLOAD_SELECTION) && skeletonCount == 0 && position in items.indices) {
      holder.tile.bindSelection(pickedNumbers[items[position].id])
      return
    }
    super.onBindViewHolder(holder, position, payloads)
  }

  override fun onViewRecycled(holder: Holder) {
    holder.tile.cancelPending()
    holder.tile.setPressedVisual(false)
    super.onViewRecycled(holder)
  }

  override fun onViewDetachedFromWindow(holder: Holder) {
    holder.tile.cancelPending()
    super.onViewDetachedFromWindow(holder)
  }

  companion object {
    private const val PAYLOAD_SELECTION = "selection"
  }
}
