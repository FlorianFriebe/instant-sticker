/** Sticker-Magnet symbol: the magnet tilted by 45°, solid (on, header) or as a line (off, editor). */
import Svg, { G, Path } from 'react-native-svg';

interface StickerFangIconProps {
  size?: number;
  color: string;
  /** Solid magnet (Sticker-Magnet on, header) or line (off, quiet places). */
  variant?: 'filled' | 'outline';
}

/** Upright magnet on the 256 grid of the Phosphor icons; the gap between body and poles is see-through. */
const SOLID =
  'M30 152V122a98 98 0 0 1 196 0v30h-60v-30a38 38 0 0 0-76 0v30z' +
  'M30 170h60v38a12 12 0 0 1-12 12H42a12 12 0 0 1-12-12zM166 170h60v38a12 12 0 0 1-12 12h-36a12 12 0 0 1-12-12z';
const LINE =
  'M38 122a90 90 0 0 1 180 0v82a12 12 0 0 1-12 12h-28a12 12 0 0 1-12-12v-82a38 38 0 0 0-76 0v82a12 12 0 0 1-12 12H50a12 12 0 0 1-12-12z' +
  'M38 164h52M166 164h52';
/** Same line as Phosphor `bold`. */
const STROKE = 24;
/** Tilted, then moved so that the poles stay inside the canvas. */
const TILT = 'translate(-6 -6) rotate(-45 128 128)';

/** Same shape as the Android drawables ic_magnet and ic_magnet_outline (source: assets/brand/symbols). */
export function StickerFangIcon({ size = 24, color, variant = 'filled' }: StickerFangIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256">
      <G transform={TILT}>
        {variant === 'filled' ? (
          <Path d={SOLID} fill={color} />
        ) : (
          <Path d={LINE} fill="none" stroke={color} strokeWidth={STROKE} strokeLinejoin="round" />
        )}
      </G>
    </Svg>
  );
}
