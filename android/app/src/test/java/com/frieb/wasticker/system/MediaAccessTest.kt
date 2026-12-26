package com.frieb.wasticker.system

import android.Manifest.permission.READ_EXTERNAL_STORAGE
import android.Manifest.permission.READ_MEDIA_IMAGES
import android.Manifest.permission.READ_MEDIA_VIDEO
import android.Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MediaAccessTest {
  private fun access(sdk: Int, vararg granted: String) = MediaAccess.of(sdk) { it in granted }

  @Test
  fun singlePhotosAreNotFullAccess() {
    assertEquals(MediaAccess.PARTIAL, access(34, READ_MEDIA_VISUAL_USER_SELECTED))
  }

  @Test
  fun allPhotosAreFullAccess() {
    // Android grants the "selected" permission along with the full ones.
    assertEquals(MediaAccess.FULL, access(34, READ_MEDIA_IMAGES, READ_MEDIA_VIDEO, READ_MEDIA_VISUAL_USER_SELECTED))
    assertEquals(MediaAccess.FULL, access(33, READ_MEDIA_IMAGES))
    assertEquals(MediaAccess.FULL, access(30, READ_EXTERNAL_STORAGE))
  }

  @Test
  fun nothingGrantedIsNoAccess() {
    listOf(30, 33, 34, 36).forEach { assertEquals(MediaAccess.NONE, access(it)) }
  }

  @Test
  fun asksForSingleTogetherWithAllFromAndroid14() {
    assertTrue(READ_MEDIA_VISUAL_USER_SELECTED in MediaAccess.permissions(34))
    assertFalse(READ_MEDIA_VISUAL_USER_SELECTED in MediaAccess.permissions(33))
  }
}
