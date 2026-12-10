import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '../ui/Text';
import { X } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated';
import { listLayout, popIn, PressableScale, shrinkOut } from '../../motion';
import type { LoadedMedia } from '../../types';
import { Card } from '../ui';
import { INBOX_GAP, formatDuration, inboxColumnsFor, inboxTileSize } from './galleryLayout';
import { mediaLabel } from './mediaLabel';

interface CaptureInboxProps {
  items: LoadedMedia[];
  onSelectMedia: (media: LoadedMedia) => void;
  onRemoveItem: (uri: string) => void;
  onClear: () => void;
}

const REMOVE_SIZE = 20;
const GO_HEIGHT = 36;

/** Card with the screenshots/recordings caught by "Sticker-Magnet" (up to 2 rows). */
export const CaptureInbox: React.FC<CaptureInboxProps> = ({ items, onSelectMedia, onRemoveItem, onClear }) => {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  // More columns in wide windows (tablet, unfolded foldable); the card always shows 2 rows at most.
  const { width } = useWindowDimensions();
  const columns = inboxColumnsFor(width);
  const side = inboxTileSize(width, columns);
  const tileSize = { width: side, height: side };
  const maxCollapsed = columns * 2;

  const overflow = !expanded && items.length > maxCollapsed;
  const visible = overflow ? items.slice(0, maxCollapsed - 1) : items;
  const hiddenCount = items.length - visible.length;

  return (
    <Card style={styles.card}>
      <View style={styles.headRow}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{items.length} neu</Text>
        <Pressable onPress={onClear} hitSlop={8} accessibilityRole="button">
          <Text style={[styles.clear, { color: colors.textSecondary }]}>Leeren</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            const newest = items[0];
            if (newest) onSelectMedia(newest);
          }}
          accessibilityRole="button"
          accessibilityLabel="Neueste Aufnahme öffnen"
          style={({ pressed }) => [styles.go, { backgroundColor: colors.inverse, opacity: pressed ? 0.8 : 1 }]}
        >
          <Text style={[styles.goText, { color: colors.inverseText }]}>Los</Text>
        </Pressable>
      </View>

      {/* C6: a new capture pops in, C4: a removed one shrinks away and the rest move up.
          Tiles already there when the inbox appears don't pop. */}
      <LayoutAnimationConfig skipEntering>
        <View style={styles.grid}>
          {visible.map((cap) => (
            <Animated.View key={cap.uri} entering={popIn} exiting={shrinkOut} layout={listLayout}>
              <PressableScale
                onPress={() => onSelectMedia(cap)}
                pressedScale={Motion.pressScaleDeep}
                accessibilityRole="button"
                accessibilityLabel={`Aufnahme: ${mediaLabel(cap)}`}
                accessibilityHint="Öffnet den Editor"
                style={[styles.tile, tileSize, { backgroundColor: colors.thumb }]}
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
                  onPress={() => onRemoveItem(cap.uri)}
                  hitSlop={6}
                  accessibilityLabel="Aufnahme entfernen"
                  style={[styles.remove, { backgroundColor: colors.mediaBadge }]}
                >
                  <X size={10} color={colors.mediaBadgeText} weight="bold" />
                </Pressable>
              </PressableScale>
            </Animated.View>
          ))}
          {overflow && (
            <Animated.View layout={listLayout}>
              <Pressable
                onPress={() => setExpanded(true)}
                accessibilityLabel="Alle Aufnahmen zeigen"
                style={[styles.tile, tileSize, styles.more, { backgroundColor: colors.segment }]}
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
