/** A group of identical stickers with a selectable copy to keep. */
import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { glide, PressableScale, usePagerGesture } from '../../motion';
import { listLayout, shrinkOut } from '../../motion/listMotion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space, StickerLibraryLayout } from '../../theme';
import { stickerStillUri } from '../PacksTab/stickerUri';
import { Text } from '../ui/Text';
import type { DuplicateStickerGroup } from './allStickers';

interface DuplicateGroupCardProps {
  group: DuplicateStickerGroup;
  busy: boolean;
  onDelete: (group: DuplicateStickerGroup, keep: string) => void;
  /** Only the first group explains the orange frame ("· orange bleibt", #286). */
  hint?: boolean;
}

const tile = StickerLibraryLayout.groupTile;
const stride = tile + Space.md;

export function DuplicateGroupCard({ group, busy, onDelete, hint = false }: DuplicateGroupCardProps) {
  const { colors } = useTheme();
  const pager = usePagerGesture();
  const [selected, setSelected] = useState(group.key);
  const selectedIndex = group.members.findIndex((entry) => entry.key === selected);
  const keeper = Math.max(0, selectedIndex);
  const outline = useSharedValue(keeper * stride);
  useEffect(() => { outline.set(glide(keeper * stride)); }, [keeper, outline]);
  const ring = useAnimatedStyle(() => ({ transform: [{ translateX: outline.get() }] }));
  return (
    <Animated.View layout={listLayout} exiting={shrinkOut}>
      <View style={[styles.card, { backgroundColor: colors.card }]}>
      <View style={styles.header}>
        <Text numberOfLines={1} style={[styles.title, { color: colors.textPrimary }]}>
          {group.members.length}× gleich
          {hint ? <Text style={[styles.hint, { color: colors.textSecondary }]}> · orange bleibt</Text> : null}
        </Text>
        <PressableScale disabled={busy} onPress={() => onDelete(group, group.members[keeper]!.key)}
          accessibilityRole="button" style={[styles.delete, { backgroundColor: colors.control, opacity: busy ? 0.55 : 1 }]}>
          <Text style={[styles.deleteLabel, { color: colors.textPrimary }]}>Kopien löschen</Text>
        </PressableScale>
      </View>
      <ScrollView horizontal block={pager} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.copies}>
        {group.members.map(({ key, pack, sticker }, i) => {
          const on = i === keeper;
          return (
            <PressableScale key={key} accessibilityRole="button" accessibilityState={{ selected: on, disabled: busy }}
              accessibilityLabel={`Sticker aus ${pack.name} behalten`} onPress={() => setSelected(key)}
              disabled={busy} style={styles.copy}>
              <Image source={{ uri: stickerStillUri(sticker) }} resizeMode="contain"
                style={[styles.thumbnail, { opacity: on ? 1 : StickerLibraryLayout.inactiveCopyOpacity }]} />
              <Text numberOfLines={1} style={[styles.name, { color: on ? colors.textPrimary : colors.textSecondary }]}>{pack.name}</Text>
            </PressableScale>
          );
        })}
        <Animated.View pointerEvents="none" style={[styles.ring, { borderColor: colors.selection }, ring]} />
      </ScrollView>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radii.lg, padding: Space.md, gap: Space.sm + Space.xxs },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Space.sm },
  title: { fontFamily: Fonts.semibold, fontSize: FontSize.md, flexShrink: 1 },
  hint: { fontFamily: Fonts.regular },
  delete: { height: StickerLibraryLayout.copyButtonHeight, borderRadius: Radii.control, paddingHorizontal: Space.sm, justifyContent: 'center' },
  deleteLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  copies: { flexDirection: 'row', gap: Space.md },
  copy: { width: tile, alignItems: 'center', gap: Space.xs },
  thumbnail: { width: tile, height: tile, borderRadius: Radii.md },
  name: { maxWidth: tile, fontSize: FontSize.xs, fontFamily: Fonts.semibold },
  ring: { position: 'absolute', left: 0, top: 0, width: tile, height: tile, borderWidth: StickerLibraryLayout.keeperBorder, borderRadius: Radii.md },
});
