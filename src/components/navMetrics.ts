/** Sizes shared by the floating bottom bar's contents (tabs and contextual actions), so every capsule is equally tall. */
import type React from 'react';
import { Platform } from 'react-native';
import { Space } from '../theme';

/** Height of one tab or button inside the floating bar; also the 48 dp touch target. */
export const NAV_ITEM_HEIGHT = 48;
/** Space between the pill's edge and its content. */
export const NAV_PILL_PADDING = Space.xs + 2;
/** Bottom inset and total capsule height shared by tabs and contextual actions. */
export const NAV_BAR_BOTTOM = Platform.OS === 'android' ? Space.xl : Space.md;
export const NAV_PILL_HEIGHT = NAV_ITEM_HEIGHT + NAV_PILL_PADDING * 2 + 2;

/** Contextual action bar rendered inside the morphing BottomNav capsule. */
export interface BottomBarOverlay {
  key: string;
  content: React.ReactNode;
  /** Preferred capsule width before clamping to the screen width. */
  desiredWidth?: number;
}
