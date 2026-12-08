package com.frieb.wasticker.bridge

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MediaDropTargetTest {
  @Test
  fun takesPicturesAndVideos() {
    assertTrue(MediaDropTarget.accepts("image/png"))
    assertTrue(MediaDropTarget.accepts("video/mp4"))
  }

  @Test
  fun ignoresTextAndOtherFiles() {
    assertFalse(MediaDropTarget.accepts("text/plain"))
    assertFalse(MediaDropTarget.accepts("application/pdf"))
    assertFalse(MediaDropTarget.accepts(null))
  }
}
