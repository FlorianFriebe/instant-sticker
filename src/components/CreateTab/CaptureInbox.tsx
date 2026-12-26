import React, { useCallback, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  LayoutAnimationConfig,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Text } from '../ui/Text';
import { X } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { haptic, listLayout, popIn, PressableScale, quickGlide, shrinkOut, usePagerGesture } from '../../motion';
import type { LoadedMedia } from '../../types';
import { Card } from '../ui';
import { INBOX_GAP, formatDuration, inboxColumnsFor, inboxTileSize } from './galleryLayout';
import { mediaLabel } from './mediaLabel';

interface CaptureInboxProps {
  items: LoadedMedia[];
  onSelectMedia: (media: LoadedMedia) => void;
  /** False: it could not be removed, the tile comes back. */
  onRemoveItem: (uri: string) => Promise<boolean> | boolean;
  onClear: () => void;
}

const REMOVE_SIZE = 20;
const GO_HEIGHT = 36;
const SWIPE_OUT_PAD = 24;
const MIN_DISMISS_DP = 44;

interface InboxTileProps {
  cap: LoadedMedia;
  side: number;
  reduceMotion: boolean;
  onSelectMedia: (media: LoadedMedia) => void;
  onRemoveItem: CaptureInboxProps['onRemoveItem'];
}

function InboxTile({ cap, side, reduceMotion, onSelectMedia, onRemoveItem }: InboxTileProps) {
  const { colors } = useTheme();
  const pagerGesture = usePagerGesture();
  const threshold = Math.max(MIN_DISMISS_DP, side * 0.45);
  const removedRef = useRef(false);

  const tx = useSharedValue(0);
  const swipeOpacity = useSharedValue(1);
  const origin = useSharedValue(0);
  const activationX = useSharedValue(0);
  const dragX = useSharedValue(0);
  const passedThreshold = useSharedValue(false);
  const closeVersion = useSharedValue(0);

  const commitRemove = useCallback(async () => {
    if (removedRef.current) return;
    removedRef.current = true;
    if (await onRemoveItem(cap.uri)) return;
    removedRef.current = false;
    tx.set(quickGlide(0));
    swipeOpacity.set(quickGlide(1));
  }, [cap.uri, onRemoveItem, tx, swipeOpacity]);

  const pan = usePanGesture({
    block: pagerGesture,
    activeOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    failOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    onActivate: (e) => {
      'worklet';
      closeVersion.set(closeVersion.get() + 1);
      cancelAnimation(tx);
      cancelAnimation(swipeOpacity);
      const currentTx = tx.get();
      origin.set(currentTx);
      activationX.set(e.translationX);
      dragX.set(currentTx);
      passedThreshold.set(Math.abs(currentTx) >= threshold);
    },
    onUpdate: (e) => {
      'worklet';
      const drag = origin.get() + (e.translationX - activationX.get());
      dragX.set(drag);
      tx.set(reduceMotion ? 0 : drag);
      const progress = Math.min(1, Math.abs(drag) / threshold);
      swipeOpacity.set(1 - 0.55 * progress);
      const past = Math.abs(drag) >= threshold;
      if (past !== passedThreshold.get()) {
        passedThreshold.set(past);
        if (past) scheduleOnRN(haptic, 'threshold');
      }
    },
    onDeactivate: (e) => {
      'worklet';
      const currentDrag =
        typeof e.translationX === 'number'
          ? origin.get() + (e.translationX - activationX.get())
          : dragX.get();
      const pastDistance = Math.abs(currentDrag) >= threshold;
      const fastSwipe = Math.abs(e.velocityX) >= Motion.swipeCommitVelocity;
      if (!e.canceled && (pastDistance || fastSwipe)) {
        const version = closeVersion.get() + 1;
        closeVersion.set(version);
        if (reduceMotion) {
          tx.set(0);
          swipeOpacity.set(0);
          scheduleOnRN(commitRemove);
          return;
        }
        const dir = currentDrag !== 0 ? (currentDrag > 0 ? 1 : -1) : e.velocityX >= 0 ? 1 : -1;
        swipeOpacity.set(quickGlide(0));
        tx.set(
          quickGlide(dir * (side + SWIPE_OUT_PAD), (finished) => {
            'worklet';
            if (finished && closeVersion.get() === version) {
              scheduleOnRN(commitRemove);
            }
          }),
        );
        return;
      }
      if (reduceMotion) {
        tx.set(0);
        swipeOpacity.set(1);
        return;
      }
      tx.set(quickGlide(0));
      swipeOpacity.set(quickGlide(1));
    },
  });

  const swipeStyle = useAnimatedStyle(() => ({
    opacity: swipeOpacity.get(),
    transform: [{ translateX: tx.get() }],
  }));

  return (
    <Animated.View
      entering={reduceMotion ? undefined : popIn}
      exiting={reduceMotion ? undefined : shrinkOut}
      layout={reduceMotion ? undefined : listLayout}
    >
      <GestureDetector gesture={pan}>
        <Animated.View style={swipeStyle}>
          <PressableScale
            onPress={() => onSelectMedia(cap)}
            pressedScale={Motion.pressScaleDeep}
            accessibilityRole="button"
            accessibilityLabel={`Aufnahme: ${mediaLabel(cap)}`}
            accessibilityHint="Öffnet den Editor"
            style={[styles.tile, { width: side, height: side, backgroundColor: colors.thumb }]}
          >
            <Image source={{ uri: cap.uri }} style={styles.img} resizeMode="cover" />
            {cap.kind !== 'static' && (
              <View style={[styles.badge, { backgroundColor: colors.mediaBadge }]}>
                <Text style={[styles.badgeText, { color: colors.mediaBadgeText }]}>
                  {cap.kind === 'gif' ? 'GIF' : formatDuration(cap.durationMs)}
                </Text>
              </View>
            )}
            <Pressable
              onPress={() => void commitRemove()}
              hitSlop={6}
              accessibilityLabel="Aufnahme entfernen"
              style={[styles.remove, { backgroundColor: colors.mediaBadge }]}
            >
              <X size={10} color={colors.mediaBadgeText} weight="bold" />
            </Pressable>
          </PressableScale>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

/** Card with the screenshots/recordings caught by "Sticker-Magnet" (up to 2 rows). */
export const CaptureInbox: React.FC<CaptureInboxProps> = ({ items, onSelectMedia, onRemoveItem, onClear }) => {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  // More columns in wide windows (tablet, unfolded foldable); the card always shows 2 rows at most.
  const { width } = useWindowDimensions();
  const columns = inboxColumnsFor(width);
  const side = inboxTileSize(width, columns);
  const maxCollapsed = columns * 2;

  const overflow = !expanded && items.length > maxCollapsed;
  const visible = overflow ? items.slice(0, maxCollapsed - 1) : items;
  const hiddenCount = items.length - visible.length;

  return (
    <Card style={styles.card}>
      <View style={styles.headRow}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{items.length === 1 ? '1 Aufnahme' : `${items.length} Aufnahmen`}</Text>
        <Pressable onPress={onClear} hitSlop={8} accessibilityRole="button">
          <Text style={[styles.clear, { color: colors.textSecondary }]}>Leeren</Text>
        </Pressable>
        <PressableScale
          onPress={() => {
            const newest = items[0];
            if (newest) onSelectMedia(newest);
          }}
          accessibilityRole="button"
          accessibilityLabel="Neueste Aufnahme öffnen"
          style={[styles.go, { backgroundColor: colors.inverse }]}
        >
          <Text style={[styles.goText, { color: colors.inverseText }]}>Los</Text>
        </PressableScale>
      </View>

      {/* C6: a new capture pops in, C4: a removed one shrinks away and the rest move up.
          Tiles already there when the inbox appears don't pop. */}
      <LayoutAnimationConfig skipEntering>
        <View style={styles.grid}>
          {visible.map((cap) => (
            <InboxTile
              key={cap.uri}
              cap={cap}
              side={side}
              reduceMotion={reduceMotion}
              onSelectMedia={onSelectMedia}
              onRemoveItem={onRemoveItem}
            />
          ))}
          {overflow && (
            <Animated.View layout={reduceMotion ? undefined : listLayout}>
              <Pressable
                onPress={() => setExpanded(true)}
                accessibilityLabel="Alle Aufnahmen zeigen"
                style={[styles.tile, { width: side, height: side }, styles.more, { backgroundColor: colors.segment }]}
              >
                <Text style={[styles.moreText, { color: colors.textPrimary }]}>+{hiddenCount}</Text>
              </Pressable>
            </Animated.View>
          )}
        </View>
      </LayoutAnimationConfig>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { padding: Space.md, gap: Space.sm + 2 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  title: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  clear: { fontFamily: Fonts.medium, fontSize: FontSize.body },
  go: {
    height: GO_HEIGHT,
    paddingHorizontal: Space.lg,
    borderRadius: Radii.pill,
    justifyContent: 'center',
  },
  goText: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: INBOX_GAP },
  tile: {
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  img: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    right: Space.xs,
    bottom: Space.xs,
    paddingHorizontal: Space.xs + 1,
    paddingVertical: 1,
    borderRadius: Radii.sm - 2,
  },
  badgeText: { fontFamily: Fonts.semibold, fontSize: FontSize.micro },
  remove: {
    position: 'absolute',
    top: Space.xs,
    right: Space.xs,
    width: REMOVE_SIZE,
    height: REMOVE_SIZE,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  more: { alignItems: 'center', justifyContent: 'center' },
  moreText: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
});
