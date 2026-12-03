import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface StickerFangIconProps {
  size?: number;
  color: string;
  /** Line width in the 24-unit box; 2 matches Phosphor "bold", 1.6 "regular". */
  strokeWidth?: number;
}

/**
 * Sticker-Fang symbol (S2): a sticker with a peeled corner and a lightning bolt.
 * Same shape as the Android drawables ic_qs_sticker and ic_widget_catch.
 */
export function StickerFangIcon({ size = 24, color, strokeWidth = 2 }: StickerFangIconProps) {
  const line = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6 3.5h12A2.5 2.5 0 0 1 20.5 6v8l-6.5 6.5H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.5z" {...line} />
      <Path d="M20.5 14h-4a2.5 2.5 0 0 0-2.5 2.5v4" {...line} />
      <Path d="M12.5 7l-3 4.5h3.5l-2 3.5" {...line} />
    </Svg>
  );
}
