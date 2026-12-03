import React, { useState } from 'react';
import { FlatList, Image, Modal, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { X } from 'phosphor-react-native';
import { haptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, DarkColors, Fonts, FontSize, Motion, Space } from '../../theme';
import type { StickerItemInfo } from '../../types';
import { GlassButton } from '../ui';
import { sheetRelease } from '../ui/sheetMath';
import { StickerActionBar } from './StickerActionBar';

/** Largest edge of the sticker in the full-screen view. */
const MAX_STICKER = 360;

interface StickerViewerProps {
  stickers: StickerItemInfo[];
  /** File name of the sticker to show; null hides the view. */
  fileName: string | null;
  onClose: () => void;
  onShare: (s: StickerItemInfo) => void;
  onCopy: (s: StickerItemInfo) => void;
  onEdit: (s: StickerItemInfo) => void;
  onAdjust: (s: StickerItemInfo) => void;
  onDelete: (s: StickerItemInfo) => void;
}

/**
 * Full-screen view after a short tap: swipe sideways between the stickers,
 * pull down (or back) to close, actions at the bottom.
 */
export const StickerViewer: React.FC<StickerViewerProps> = ({ stickers, fileName, onClose, ...actions }) => {
  const start = stickers.findIndex((s) => s.fileName === fileName);
  return (
    <Modal
      visible={start >= 0}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <SafeAreaProvider>
        {start >= 0 && <ViewerBody key={fileName} stickers={stickers} start={start} onClose={onClose} {...actions} />}
      </SafeAreaProvider>
    </Modal>
  );
};

type ViewerBodyProps = Omit<StickerViewerProps, 'fileName'> & { start: number };

function ViewerBody({ stickers, start, onClose, onShare, onCopy, onEdit, onAdjust, onDelete }: ViewerBodyProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(start);
  const offset = useSharedValue(0);
  const current = stickers[Math.min(index, stickers.length - 1)];
  const size = Math.min(width - Space.xl * 2, MAX_STICKER);

  const pan = usePanGesture({
    activeOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    failOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    onUpdate: (e) => {
      'worklet';
      offset.set(Math.max(0, e.translationY));
    },
    onDeactivate: (e) => {
      'worklet';
      if (sheetRelease(offset.get(), e.velocityY, height, Motion.swipeCommitFraction, Motion.swipeCommitVelocity)) {
        scheduleOnRN(onClose);
      } else {
        offset.set(withSpring(0, Motion.snap));
      }
    },
  });

  const pageStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.get() }, { scale: interpolate(offset.get(), [0, height], [1, 0.8], 'clamp') }],
  }));
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offset.get(), [0, height * 0.5], [1, 0.3], 'clamp'),
  }));

  if (!current) return null;
  return (
    <GestureHandlerRootView style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.viewer }, backdropStyle]} />
      <View style={[styles.top, { paddingTop: insets.top + Space.md }]}>
        <GlassButton
          icon={<X size={20} color={Brand.white} weight="bold" />}
          onPress={onClose}
          accessibilityLabel="Schließen"
          size={44}
          style={{ backgroundColor: DarkColors.glass, borderColor: DarkColors.glassBorder }}
        />
        <Text style={styles.counter}>
          {index + 1} / {stickers.length}
        </Text>
        <Text style={styles.emojis}>{current.emojis.join(' ')}</Text>
      </View>

      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.pager, pageStyle]}>
          <FlatList
            data={stickers}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={start}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            keyExtractor={(s) => s.fileName}
            onMomentumScrollEnd={(e) => {
              const next = Math.round(e.nativeEvent.contentOffset.x / width);
              if (next !== index) {
                haptic('select');
                setIndex(next);
              }
            }}
            renderItem={({ item }) => (
              <View style={[styles.page, { width }]}>
                <Image
                  source={{ uri: `${item.fileUri}?v=${item.createdAt}` }}
                  style={{ width: size, height: size }}
                  resizeMode="contain"
                  accessibilityLabel="Sticker"
                />
              </View>
            )}
          />
        </Animated.View>
      </GestureDetector>

      <StickerActionBar
        count={1}
        onShare={() => onShare(current)}
        onCopy={() => onCopy(current)}
        onEdit={() => onEdit(current)}
        onAdjust={() => onAdjust(current)}
        onDelete={() => onDelete(current)}
        style={[styles.bar, { marginBottom: insets.bottom + Space.lg }]}
      />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingHorizontal: Space.lg,
  },
  counter: { flex: 1, color: Brand.white, fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  emojis: { fontSize: FontSize.title },
  pager: { flex: 1 },
  page: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bar: { marginHorizontal: Space.lg },
});
