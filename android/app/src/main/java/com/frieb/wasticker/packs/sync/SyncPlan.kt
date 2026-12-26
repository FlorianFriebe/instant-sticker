package com.frieb.wasticker.packs.sync

/**
 * Google-Drive-Sync: decides per pack what to do by comparing three fingerprints:
 * this device now ([local]), the Drive copy ([remote]) and the state after the last sync ([base]).
 * Pure function, so every case is unit tested. A pack deleted on one device becomes a
 * tombstone in Drive and is then deleted on the others; when both sides changed the same
 * pack, the stickers of both versions are merged into one pack.
 */
object SyncPlan {
  /** A pack in the Drive index; [fingerprint] is null for a deleted pack (tombstone). */
  data class Remote(val fingerprint: String?)

  sealed class Action {
    abstract val id: String

    /** Send the local pack to Drive. */
    data class Upload(override val id: String) : Action()

    /** Replace or create the local pack with the Drive version. */
    data class Download(override val id: String) : Action()

    /** Both changed: all stickers of both versions into one pack ([SyncMerge]), then upload it. */
    data class Merge(override val id: String) : Action()

    /** Deleted on another device: delete it here too. */
    data class DeleteLocal(override val id: String) : Action()

    /** Deleted here: delete it in Drive and leave a tombstone for the other devices. */
    data class DeleteRemote(override val id: String) : Action()

    /** Same on both sides: only remember the fingerprint as synced. */
    data class Remember(override val id: String, val fingerprint: String) : Action()

    /** Gone everywhere: forget it. */
    data class Forget(override val id: String) : Action()
  }

  /** [deletedHere]: packs the person deleted on this device ([com.frieb.wasticker.packs.DeletedPacks]). */
  fun plan(
    local: Map<String, String>,
    remote: Map<String, Remote>,
    base: Map<String, String>,
    deletedHere: Set<String>,
  ): List<Action> {
    val ids = (local.keys + remote.keys + base.keys).toSortedSet()
    return ids.mapNotNull { id -> decide(id, local[id], remote[id], base[id], id in deletedHere) }
  }

  private fun decide(id: String, l: String?, r: Remote?, b: String?, deletedHere: Boolean): Action? {
    val rFp = r?.fingerprint
    return when {
      l != null && rFp != null -> when {
        l == rFp -> if (b == l) null else Action.Remember(id, l)
        rFp == b -> Action.Upload(id)
        l == b -> Action.Download(id)
        else -> Action.Merge(id)
      }
      // Only here: new, or the Drive copy is gone. A tombstone wins unless the pack changed here since.
      l != null -> if (r != null && b != null && l == b) Action.DeleteLocal(id) else Action.Upload(id)
      // Only in Drive: deleted here, new from another device, or lost here (damaged pack list).
      rFp != null -> if (deletedHere && rFp == b) Action.DeleteRemote(id) else Action.Download(id)
      // Neither side has it (tombstone or nothing): drop the remembered state.
      else -> if (b != null) Action.Forget(id) else null
    }
  }
}
