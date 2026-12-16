/** Applies the sticker colour and edge effects to the picture layer in the editor. */
import { Platform, requireNativeComponent, View, type ViewProps } from 'react-native';
import { lookOps, previewFilter, type LookOp } from '../../look/lookMath';
import type { LookSettings } from '../../types';

type LookBounds = readonly [left: number, top: number, right: number, bottom: number];

interface NativeLookProps extends ViewProps {
  look: LookOp[];
  lookBounds?: LookBounds;
}

const NativeLook = Platform.OS === 'android' ? requireNativeComponent<NativeLookProps>('StickerLookView') : null;

interface LookLayerProps extends ViewProps {
  look?: LookSettings;
  lookBounds?: LookBounds;
}

export function LookLayer({ look, lookBounds, style, ...props }: LookLayerProps) {
  if (NativeLook) return <NativeLook {...props} style={style} look={look ? lookOps(look) : []} lookBounds={lookBounds} />;
  return <View {...props} style={[style, look && { filter: previewFilter(look) }]} />;
}
