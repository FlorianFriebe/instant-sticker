package com.frieb.wasticker.packs

/**
 * "Packs wiederherstellen" with a preview: how each pack in a backup relates to the packs on the
 * phone, and what happens to it unless the person chooses otherwise. Nothing is overwritten
 * without being asked. Pure so it can be unit tested.
 */
object RestorePlan {
  enum class Match(val code: String) {
    /** No pack on the phone has this name. */
    NEW("new"),

    /** A pack on the phone has exactly these stickers already. */
    SAME("same"),

    /** A pack on the phone has this name but other stickers. */
    CONFLICT("conflict"),
  }

  enum class Choice(val code: String) {
    /** Add as its own pack ("Beide behalten"; a name that exists gets a number). */
    KEEP("keep"),

    /** Replace the pack with the same name, keeping its place and its WhatsApp link. */
    REPLACE("replace"),
    SKIP("skip"),
    ;

    companion object {
      fun of(code: String?): Choice? = entries.firstOrNull { it.code == code }
    }
  }

  /** A pack as the plan compares it: its name and the fingerprint of its stickers. */
  data class Pack(
    val id: String,
    val name: String,
    val fingerprint: String,
  )

  private fun key(name: String) = name.trim().lowercase()

  fun match(
    incoming: Pack,
    local: List<Pack>,
  ): Match =
    when {
      local.any { it.fingerprint == incoming.fingerprint } -> Match.SAME
      local.any { key(it.name) == key(incoming.name) } -> Match.CONFLICT
      else -> Match.NEW
    }

  /** What the preview starts with: new and conflicting packs are added, identical ones skipped. */
  fun defaultChoice(match: Match): Choice = if (match == Match.SAME) Choice.SKIP else Choice.KEEP

  /** The local pack a "replace" overwrites: the one with the same name. Null means add instead. */
  fun replaceTarget(
    incoming: Pack,
    local: List<Pack>,
  ): Pack? = local.firstOrNull { key(it.name) == key(incoming.name) }
}
