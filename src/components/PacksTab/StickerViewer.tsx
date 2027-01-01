import React, { useRef, useState } from 'react';
import {
  FlatList,
  Image,
  type LayoutChangeEvent,
  Modal,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text } from '../ui/Text';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Star, Tag, X } from '../../icons';
import { glide, haptic, PressableScale, type WindowRect } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, DarkColors, Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import type { StickerItemInfo } from '../../types';
import { GlassButton } from '../ui';
import { sheetRelease } from '../ui/sheetMath';
import { StickerSoundPlayer } from './StickerSoundPlayer';
import { StickerActionBar } from './StickerActionBar';
import { DraggableSticker } from './DraggableSticker';

/** Largest edge of the sticker in the full-screen view. */
const MAX_STICKER = 360;

interface StickerViewerProps {
  packId?: string;
  stickers: StickerItemInfo[];
  /** File name of the sticker to show; null hides the view. */
  fileName: string | null;
  /** The tapped tile on screen: the view grows out of it and shrinks back into it (U2). */
  origin?: WindowRect | null;
  onClose: () => void;
  onShare: (s: StickerItemInfo) => void;
  onCopy: (s: StickerItemInfo) => void;
  /** Opens the sticker in the editor. */
  onEdit: (s: StickerItemInfo) => void;
  onSound?: (s: StickerItemInfo) => void;
  /** Emoji tags for WhatsApp search. */
  onEditTags: (s: StickerItemInfo) => void;
  onMakeTrayIcon: (s: StickerItemInfo) => void;
  onDelete: (s: StickerItemInfo) => void;
}

/**
 * Full-screen view after a short tap: grows out of the tapped tile, swipe
 * sideways between the stickers, pull down (or back) to close, actions at the bottom.
 */
export const StickerViewer: React.FC<StickerViewerProps> = ({ stickers, fileName, origin = null, ...props }) => {
  const start = stickers.findIndex((s) => s.fileName === fileName);
  if (start < 0) return null;
  return <ViewerBody key={fileName} stickers={stickers} start={start} origin={origin} {...props} />;
};

type ViewerBodyProps = Omit<StickerViewerProps, 'fileName' | 'origin'> & { start: number; origin: WindowRect | null };

function ViewerBody({
  packId,
  stickers,
  start,
  origin,
  onClose,
  onShare,
  onCopy,
  onEdit,
  onSound,
  onEditTags,
  onMakeTrayIcon,
  onDelete,
}: ViewerBodyProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [selected, setSelected] = useState(stickers[start]?.fileName);
  const position = stickers.findIndex((s) => s.fileName === selected);
  const index = position < 0 ? start : position;
  const offset = useSharedValue(0);
  const dragOrigin = useSharedValue(0);
  const activationY = useSharedValue(0);
  const dismissing = useSharedValue(false);
  const current = stickers[index];
  const size = Math.max(100, Math.min(width - Space.xl * 2, height - 250, MAX_STICKER));
  // U2: 0 = still in the tile, 1 = open. Closing runs it back to 0.
  const intro = useSharedValue(0);
  // Fly back into the tile on close only while the first sticker is shown.
  const toTile = useSharedValue(origin ? 1 : 0);
  const pagerCenter = useSharedValue<{ x: number; y: number } | null>(null);
  const started = useRef(false);
  const closing = useRef(false);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    dismissing.set(true);
    if (index !== start) toTile.set(0);
    offset.set(glide(0));
    intro.set(
      glide(0, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(onClose);
      })
    );
  };

  const onPagerLayout = (e: LayoutChangeEvent) => {
    const { x, y, width: w, height: h } = e.nativeEvent.layout;
    pagerCenter.set({ x: x + w / 2, y: y + h / 2 });
    if (!started.current && !closing.current) {
      started.current = true;
      intro.set(glide(1));
    }
  };

  const pan = usePanGesture({
    activeOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    failOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    maxPointers: 1,
    onActivate: (e) => {
      'worklet';
      if (dismissing.get()) return;
      cancelAnimation(offset);
      dragOrigin.set(offset.get());
      activationY.set(e.translationY);
    },
    onUpdate: (e) => {
      'worklet';
      if (dismissing.get()) return;
      offset.set(Math.max(0, dragOrigin.get() + e.translationY - activationY.get()));
    },
    onDeactivate: (e) => {
      'worklet';
      if (dismissing.get()) return;
      if (!e.canceled && sheetRelease(offset.get(), e.velocityY, height, Motion.swipeCommitFraction, Motion.swipeCommitVelocity)) {
        dismissing.set(true);
        scheduleOnRN(close);
      } else {
        const velocity = e.canceled ? 0 : Math.min(0, e.velocityY);
        offset.set(withSpring(0, { ...Motion.snap, velocity }));
      }
    },
  });

  const dragScale = (o: number) => {
    'worklet';
    return interpolate(o, [0, height], [1, 0.8], 'clamp');
  };
  // While travelling, a single copy of the sticker flies between tile and middle;
  // the pager (with its neighbours) only shows once it has arrived.
  const pageStyle = useAnimatedStyle(() => {
    const p = intro.get();
    const o = offset.get();
    const flying = toTile.get() === 1;
    return {
      opacity: flying ? (p >= 1 ? 1 : 0) : p,
      transform: [{ translateY: o }, { scale: dragScale(o) * (flying ? 1 : 0.92 + 0.08 * p) }],
    };
  });
  const flyStyle = useAnimatedStyle(() => {
    const p = intro.get();
    const c = pagerCenter.get();
    if (!origin || !c || toTile.get() !== 1 || p >= 1) return { opacity: 0 };
    const o = offset.get();
    const from = origin.width / size;
    const dx = (origin.x + origin.width / 2 - c.x) * (1 - p);
    const dy = (origin.y + origin.height / 2 - c.y) * (1 - p);
    return {
      opacity: 1,
      borderRadius: Radii.lg * (1 - p),
      transform: [
        { translateX: c.x - size / 2 + dx },
        { translateY: c.y - size / 2 + dy + o },
        { scale: (from + (1 - from) * p) * dragScale(o) },
      ],
    };
  });
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: intro.get() * interpolate(offset.get(), [0, height * 0.5], [1, 0.3], 'clamp'),
  }));
  const chromeStyle = useAnimatedStyle(() => ({ opacity: intro.get() }));

  if (!current) return null;
  const startSticker = stickers[start];
  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}
    >
      <SafeAreaProvider>
        <GestureHandlerRootView style={styles.root}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.viewer }, backdropStyle]} />
          <Animated.View style={[styles.top, { paddingTop: insets.top + Space.md }, chromeStyle]}>
            <GlassButton
              icon={<X size={20} color={Brand.white} weight="bold" />}
              onPress={close}
              accessibilityLabel="Schließen"
              size={44}
              style={{ backgroundColor: DarkColors.glass, borderColor: DarkColors.glassBorder }}
            />
            <Text style={styles.counter}>
              {index + 1} / {stickers.length}
            </Text>
            <Text style={styles.emojis}>{current.emojis.join(' ')}</Text>
          </Animated.View>

          <GestureDetector gesture={pan}>
            <Animated.View style={[styles.pager, pageStyle]} onLayout={onPagerLayout}>
              {/* Rebuild pixel offsets at the current page when the window changes width. */}
              <FlatList
                key={width}
                testID="sticker-pager"
                data={stickers}
                extraData={current.fileName}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                initialScrollIndex={index}
                getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
                keyExtractor={(s) => s.fileName}
                onMomentumScrollEnd={(e) => {
                  const next = Math.round(e.nativeEvent.contentOffset.x / width);
                  if (next !== index && stickers[next]) {
                    haptic('tick');
                    setSelected(stickers[next].fileName);
                  }
                }}
                renderItem={({ item }) => (
                  <View style={[styles.page, { width }]}>
                    <DraggableSticker packId={packId} item={item} size={size} />
                    {packId && item.fileName === current.fileName && item.hasSound && (
                      <View style={[styles.soundAction, { top: '50%', marginTop: size / 2 }]}>
                        <StickerSoundPlayer key={item.fileName} packId={packId} fileName={item.fileName} />
                      </View>
                    )}
                  </View>
                )}
              />
            </Animated.View>
          </GestureDetector>

          {startSticker && (
            <Animated.View pointerEvents="none" style={[styles.fly, { width: size, height: size }, flyStyle]}>
              <Image
                source={{ uri: `${startSticker.fileUri}?v=${startSticker.createdAt}` }}
                style={styles.flyImg}
                resizeMode="contain"
              />
            </Animated.View>
          )}

          <Animated.View style={chromeStyle}>
            <View style={styles.chips}>
              <PressableScale
                onPress={() => onEditTags(current)}
                accessibilityRole="button"
                style={[styles.chip, { backgroundColor: DarkColors.glass, borderColor: DarkColors.glassBorder }]}
              >
                <Tag size={18} color={Brand.white} weight="bold" />
                <Text style={styles.chipText}>Emojis ändern</Text>
              </PressableScale>
              <PressableScale
                onPress={() => onMakeTrayIcon(current)}
                accessibilityRole="button"
                style={[styles.chip, { backgroundColor: DarkColors.glass, borderColor: DarkColors.glassBorder }]}
              >
                <Star size={18} color={Brand.white} weight="bold" />
                <Text style={styles.chipText}>Als Pack-Symbol</Text>
              </PressableScale>
            </View>
            <StickerActionBar
              count={1}
              onShare={() => onShare(current)}
              onCopy={() => onCopy(current)}
              onEdit={() => onEdit(current)}
              onSound={onSound && current.hasSound ? () => onSound(current) : undefined}
              onDelete={() => onDelete(current)}
              style={[styles.bar, { marginBottom: insets.bottom + Space.lg }]}
            />
          </Animated.View>
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </Modal>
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
  soundAction: { position: 'absolute', alignSelf: 'center' },
  bar: { marginHorizontal: Space.lg },
  chips: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Space.sm,
    marginHorizontal: Space.lg,
    marginBottom: Space.md,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.sm + 2,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  chipText: { color: Brand.white, fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  fly: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  flyImg: { width: '100%', height: '100%' },
});
