package com.frieb.wasticker.packs

import android.content.Context
import org.json.JSONArray
import java.io.File

/**
 * Packs the person deleted on this device, until the Drive sync has passed that on. Without this note
 * a pack that is merely missing (damaged pack list) would look deleted and vanish from Drive, too.
 */
internal object DeletedPacks {
  private const val FILE = "deleted_packs.json"

  private fun file(context: Context) = File(context.filesDir, FILE)

  @Synchronized
  fun ids(context: Context): Set<String> = try {
    val arr = JSONArray(file(context).readText())
    (0 until arr.length()).map(arr::getString).toSet()
  } catch (_: Exception) {
    emptySet() // missing or damaged: nothing is deleted in Drive for it
  }

  @Synchronized
  fun add(context: Context, id: String) = write(context, ids(context) + id)

  @Synchronized
  fun remove(context: Context, id: String) = write(context, ids(context) - id)

  /** After a sync: only [ids] still have to be passed on. */
  @Synchronized
  fun retain(context: Context, ids: Set<String>) = write(context, ids(context) intersect ids)

  private fun write(context: Context, ids: Set<String>) {
    if (ids == ids(context)) return
    val target = file(context)
    val staged = File(target.parentFile, "$FILE.new")
    staged.writeText(JSONArray(ids.sorted()).toString())
    if (!staged.renameTo(target)) staged.delete()
  }
}
