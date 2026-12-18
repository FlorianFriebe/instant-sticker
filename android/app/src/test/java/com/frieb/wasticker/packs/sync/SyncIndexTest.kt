package com.frieb.wasticker.packs.sync

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Test

class SyncIndexTest {
  @Test
  fun driveIndexRoundTripKeepsTombstones() {
    val d = SyncIndex.Drive(
      mapOf(
        "a" to SyncIndex.Entry("f1", "id1", "Katzen"),
        "b" to SyncIndex.Entry(null, null, "Alt"),
      ),
    )
    val back = SyncIndex.parseDrive(SyncIndex.serializeDrive(d))
    assertEquals(d, back)
    assertEquals(SyncPlan.Remote(null), back.remote()["b"])
  }

  @Test
  fun missingOrBrokenIndexIsEmpty() {
    assertEquals(emptyMap<String, SyncIndex.Entry>(), SyncIndex.parseDrive(null).packs)
    assertEquals(emptyMap<String, SyncIndex.Entry>(), SyncIndex.parseDrive("{kaputt").packs)
  }

  @Test(expected = IllegalStateException::class)
  fun newerFormatIsRefused() {
    SyncIndex.parseDrive("""{"format":99,"packs":{}}""")
  }

  @Test
  fun baseRoundTrip() {
    val b = SyncIndex.Base("a@b.de", mapOf("x" to "f"), 42L)
    assertEquals(b, SyncIndex.parseBase(SyncIndex.serializeBase(b)))
    assertEquals(SyncIndex.Base(null, emptyMap(), 0L), SyncIndex.parseBase(null))
  }

  @Test
  fun fingerprintChangesWhenSoundChanges() {
    val picture = byteArrayOf(1, 2)
    val quiet = SyncIndex.fingerprint("Pack", false, listOf(SyncIndex.Sticker(picture, emptyList())))
    val loud = SyncIndex.fingerprint("Pack", false, listOf(SyncIndex.Sticker(picture, emptyList(), byteArrayOf(3))))
    assertNotEquals(quiet, loud)
  }

  @Test
  fun fingerprintFollowsContent() {
    val s1 = SyncIndex.Sticker(byteArrayOf(1, 2), listOf("😂"))
    val s2 = SyncIndex.Sticker(byteArrayOf(3), listOf("🔥"))
    val fp = SyncIndex.fingerprint("Pack", false, listOf(s1, s2))
    assertEquals(
      fp,
      SyncIndex.fingerprint("Pack", false, listOf(SyncIndex.Sticker(byteArrayOf(1, 2), listOf("😂")), s2))
    )
    assertNotEquals(fp, SyncIndex.fingerprint("Pack", false, listOf(s2, s1)))
    assertNotEquals(fp, SyncIndex.fingerprint("Pack 2", false, listOf(s1, s2)))
    assertNotEquals(
      fp,
      SyncIndex.fingerprint("Pack", false, listOf(SyncIndex.Sticker(byteArrayOf(1, 2), listOf("❤️")), s2))
    )
  }
}
