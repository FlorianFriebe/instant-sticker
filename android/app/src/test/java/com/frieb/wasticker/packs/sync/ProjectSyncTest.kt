package com.frieb.wasticker.packs.sync

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

/** "Wieder bearbeiten" projects in Google Drive: names, plan and the project ZIP. */
class ProjectSyncTest {
  @get:Rule val tmp = TemporaryFolder()

  @Test
  fun keyNamesTheProjectFileAndBack() {
    val key = ProjectSync.key(byteArrayOf(1, 2, 3))
    assertEquals(40, key.length)
    assertEquals(key, ProjectSync.keyOf(ProjectSync.fileName(key)))
    assertNull(ProjectSync.keyOf("pack-abc.zip"))
    assertNull(ProjectSync.keyOf("index.json"))
    assertNull(ProjectSync.keyOf("project-../x.zip"))
  }

  @Test
  fun planUploadsDownloadsAndDeletesOnlyWhenComplete() {
    val local = mapOf("a" to true, "b" to false, "c" to true)
    val remote = setOf("b", "c", "gone")
    val plan = ProjectSync.plan(local, remote, complete = true)
    assertEquals(listOf("a"), plan.upload)
    assertEquals(listOf("b"), plan.download)
    assertEquals(listOf("gone"), plan.delete)
    assertTrue(ProjectSync.plan(local, remote, complete = false).delete.isEmpty())
  }

  @Test
  fun zipRoundTrip() {
    val json = tmp.newFile("project.json").apply { writeText("{\"version\":1}") }
    val media = tmp.newFile("abc.jpg").apply { writeBytes(byteArrayOf(7, 8, 9)) }
    val bytes = ProjectSync.zip(listOf("project.json" to json, "abc.jpg" to media))!!
    val out = File(tmp.root, "out")
    ProjectSync.unzip(bytes, out)
    assertEquals("{\"version\":1}", File(out, "project.json").readText())
    assertArrayEquals(byteArrayOf(7, 8, 9), File(out, "abc.jpg").readBytes())
  }

  @Test
  fun emptyProjectIsNotUploaded() {
    assertNull(ProjectSync.zip(emptyList()))
  }

  @Test
  fun unzipRefusesPathsOutsideTheFolder() {
    val bad = ByteArrayOutputStream().also { out ->
      ZipOutputStream(out).use { z ->
        z.putNextEntry(ZipEntry("../evil.txt"))
        z.write(1)
        z.closeEntry()
      }
    }.toByteArray()
    assertThrows(IOException::class.java) { ProjectSync.unzip(bad, File(tmp.root, "x")) }
    assertTrue(!File(tmp.root, "evil.txt").exists())
  }
}
