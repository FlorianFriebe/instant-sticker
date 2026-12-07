package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class GalleryThumbnailsTest {
  @Test
  fun cacheNameIsStablePerUriAndSize() {
    val a = GalleryThumbnails.cacheName("content://media/external/images/media/12", 320)
    assertEquals(a, GalleryThumbnails.cacheName("content://media/external/images/media/12", 320))
    assertNotEquals(a, GalleryThumbnails.cacheName("content://media/external/images/media/13", 320))
    assertNotEquals(a, GalleryThumbnails.cacheName("content://media/external/images/media/12", 640))
    assertTrue(a.endsWith("_320.jpg"))
    assertEquals(40 + "_320.jpg".length, a.length)
  }
}
