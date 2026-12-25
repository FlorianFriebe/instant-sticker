package com.frieb.wasticker.system

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.io.ByteArrayOutputStream

class TombstoneTest {
  private class Message {
    private val out = ByteArrayOutputStream()

    private fun varint(value: Long) {
      var v = value
      while (v and 0x7F.inv() != 0L) {
        out.write(((v and 0x7F) or 0x80).toInt())
        v = v ushr 7
      }
      out.write(v.toInt())
    }

    fun number(id: Int, value: Long) = apply {
      varint(id * 8L)
      varint(value)
    }

    fun bytes(id: Int, value: ByteArray) = apply {
      varint(id * 8L + 2)
      varint(value.size.toLong())
      out.write(value)
    }

    fun text(id: Int, value: String) = bytes(id, value.encodeToByteArray())

    fun build(): ByteArray = out.toByteArray()
  }

  private fun thread(id: Long, name: String, vararg frames: ByteArray): ByteArray {
    val thread = Message().number(1, id).text(2, name)
    frames.forEach { thread.bytes(4, it) }
    return Message().number(1, id).bytes(2, thread.build()).build()
  }

  @Test
  fun namesTheCrashedThreadAndItsCalls() {
    val record = Message()
      .number(5, 4000)
      .number(6, 4711)
      .bytes(10, Message().text(2, "SIGSEGV").text(4, "SEGV_MAPERR").number(9, 0x10).build())
      .bytes(16, thread(4000, "main", Message().number(1, 1).text(6, "/system/lib64/libart.so").build()))
      .bytes(
        16,
        thread(
          4711,
          "mediapipe",
          Message().number(1, 0x1f0).text(6, "/data/x/base.apk!libsegment.so").build(),
          Message().number(1, 0x20).text(4, "run()").number(5, 12).text(6, "/system/lib64/libc.so").build()
        )
      )
      .build()
    assertEquals(
      "SIGSEGV, SEGV_MAPERR, Adresse 0x10, Thread mediapipe\n" +
        "  base.apk!libsegment.so 0x1f0\n" +
        "  libc.so 0x20 (run()+12)",
      Tombstone.crashedThread(record)
    )
  }

  @Test
  fun anythingElseGivesNothing() {
    assertNull(Tombstone.crashedThread("SIGSEGV /system/lib64/libart.so".encodeToByteArray()))
    assertNull(Tombstone.crashedThread(ByteArray(0)))
  }
}
