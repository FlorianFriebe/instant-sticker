/** Reads Android's record of a native crash and says in which thread and function it happened. */
package com.frieb.wasticker.system

/**
 * The record is a protobuf message (`tombstone.proto` in the Android sources). Only the few fields named
 * here are read; the memory contents in it stay out. Pure, null for anything that does not fit.
 */
object Tombstone {
  private const val CRASHED_THREAD = 6
  private const val SIGNAL = 10
  private const val ABORT_MESSAGE = 14
  private const val THREADS = 16

  private const val MAX_FRAMES = 25

  /** The signal, the crashed thread and its calls, one per line. */
  fun crashedThread(record: ByteArray): String? = runCatching { read(record) }.getOrNull()

  private fun read(record: ByteArray): String? {
    val top = fields(record)
    val tid = top.number(CRASHED_THREAD) ?: return null
    // A map entry: 1 = thread id, 2 = the thread.
    val thread = top.filter { it.id == THREADS }.map { fields(it.bytes) }
      .firstOrNull { it.number(1) == tid }?.message(2) ?: return null
    val signal = top.message(SIGNAL)
    val head = listOfNotNull(
      signal?.text(2),
      signal?.text(4),
      signal?.number(9)?.let { "Adresse 0x${it.toString(16)}" },
      "Thread ${thread.text(2)}"
    ).joinToString(", ")
    val frames = thread.filter { it.id == 4 }.take(MAX_FRAMES).map { frame(fields(it.bytes)) }
    val abort = top.text(ABORT_MESSAGE)?.takeIf { it.isNotBlank() }
    return (listOfNotNull(head, abort) + frames).joinToString("\n")
  }

  private fun frame(f: List<Field>): String {
    val place = f.text(6)?.substringAfterLast('/')?.ifEmpty { null } ?: "?"
    val function = f.text(4)?.ifEmpty { null }?.let { " ($it+${f.number(5) ?: 0})" }.orEmpty()
    return "  $place 0x${(f.number(1) ?: 0L).toString(16)}$function"
  }

  /** One field of a message: a number, or bytes (a text or another message). */
  private class Field(val id: Int, val number: Long, val bytes: ByteArray)

  private fun List<Field>.number(id: Int): Long? = firstOrNull { it.id == id }?.number

  private fun List<Field>.text(id: Int): String? = firstOrNull { it.id == id }?.bytes?.decodeToString()

  private fun List<Field>.message(id: Int): List<Field>? = firstOrNull { it.id == id }?.let { fields(it.bytes) }

  private fun fields(message: ByteArray): List<Field> {
    val out = ArrayList<Field>()
    var at = 0

    fun varint(): Long {
      var value = 0L
      var shift = 0
      while (true) {
        val b = message[at++].toInt()
        value = value or ((b and 0x7F).toLong() shl shift)
        if (b >= 0) return value
        shift += 7
      }
    }
    while (at < message.size) {
      val key = varint().toInt()
      val id = key ushr 3
      when (key and 7) {
        0 -> out.add(Field(id, varint(), NONE))
        1 -> at += 8
        2 -> {
          val size = varint().toInt()
          out.add(Field(id, 0, message.copyOfRange(at, at + size)))
          at += size
        }
        5 -> at += 4
        else -> throw IllegalArgumentException("not a protobuf message")
      }
    }
    return out
  }

  private val NONE = ByteArray(0)
}
