import Svg, { Path } from 'react-native-svg';

interface StickerFangIconProps {
  size?: number;
  color: string;
  /** Filled magnet (Sticker-Magnet on, buttons) or outline (off, quiet places). */
  variant?: 'filled' | 'outline';
}

/** Pole tips drawn lighter than the body, like in assets/brand/symbols/magnet-filled-light.svg. */
const TIP_OPACITY = 0.55;

/**
 * Sticker-Magnet symbol: the magnet tilted by 45°, filled or as an outline.
 * Same paths as the Android drawables ic_magnet and ic_magnet_outline (source: assets/brand/symbols).
 */
export function StickerFangIcon({ size = 24, color, variant = 'filled' }: StickerFangIconProps) {
  if (variant === 'outline') {
    const line = { stroke: color, strokeWidth: 1.7, strokeLinecap: 'round' as const, fill: 'none' };
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M6.23 6.23C8.9 3.55 13.24 3.55 15.92 6.23L21.15 11.46C21.56 11.87 21.56 12.54 21.15 12.95L19.52 14.57C19.23 14.87 18.75 14.87 18.46 14.57L13.02 9.13C11.94 8.05 10.2 8.05 9.13 9.13C8.05 10.2 8.05 11.94 9.13 13.02L14.57 18.46C14.87 18.75 14.87 19.23 14.57 19.52L12.95 21.15C12.54 21.56 11.87 21.56 11.46 21.15L6.23 15.92C3.55 13.24 3.55 8.9 6.23 6.23Z"
          {...line}
          strokeLinejoin="round"
        />
        <Path d="M9.41 19.1L12.31 16.2" {...line} />
        <Path d="M16.2 12.31L19.1 9.41" {...line} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M5.63 5.63C8.63 2.62 13.51 2.62 16.52 5.63L19.31 8.42L15.92 11.81L13.12 9.02C11.99 7.89 10.15 7.89 9.02 9.02C7.89 10.15 7.89 11.99 9.02 13.12L11.81 15.92L8.42 19.31L5.63 16.52C2.62 13.51 2.62 8.63 5.63 5.63Z"
        fill={color}
      />
      <Path
        d="M9.41 20.3L12.8 16.91L14.96 19.06C15.31 19.41 15.31 19.98 14.96 20.34L13.16 22.14C12.63 22.67 11.78 22.67 11.25 22.14L9.41 20.3Z"
        fill={color}
        fillOpacity={TIP_OPACITY}
      />
      <Path
        d="M16.91 12.8L20.3 9.41L22.14 11.25C22.67 11.78 22.67 12.63 22.14 13.16L20.34 14.96C19.98 15.31 19.41 15.31 19.06 14.96L16.91 12.8Z"
        fill={color}
        fillOpacity={TIP_OPACITY}
      />
    </Svg>
  );
}
