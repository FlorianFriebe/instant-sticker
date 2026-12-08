package com.frieb.wasticker.system

/**
 * Which screens may rotate: from 600 dp smallest width (tablets, unfolded foldables) the app
 * turns with the device; phones stay portrait. Android 16 ignores a fixed orientation on
 * such large screens anyway, so the layout adapts to any window size.
 */
object OrientationPolicy {
  /** Smallest width (dp) from which a screen counts as a tablet. */
  const val TABLET_MIN_WIDTH_DP = 600

  fun rotatesFreely(smallestScreenWidthDp: Int): Boolean = smallestScreenWidthDp >= TABLET_MIN_WIDTH_DP
}
