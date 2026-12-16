/** Starts a global drag from a held sticker in the full-screen viewer. */
import { useRef } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { PressableScale, type ViewHandle } from '../../motion';
import type { StickerItemInfo } from '../../types';
import { useStickerDragOut } from './useStickerDragOut';

interface DraggableStickerProps {
  packId?: string;
  item: StickerItemInfo;
  size: number;
}

export function DraggableSticker({ packId, item, size }: DraggableStickerProps) {
  const source = useRef<ViewHandle>(null);
  const drag = useStickerDragOut(packId);
  return (
    <View collapsable={false} ref={source} style={{ width: size, height: size }}>
      <PressableScale accessibilityLabel="Sticker" accessibilityHint="Halten und in eine andere App ziehen"
        style={StyleSheet.absoluteFill} onLongPress={() => void drag.start(item.fileName, source.current, false)}>
        <Image source={{ uri: `${item.fileUri}?v=${item.createdAt}` }} style={StyleSheet.absoluteFill}
          resizeMode="contain" />
      </PressableScale>
    </View>
  );
}
