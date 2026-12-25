/** Packs side by side to swipe through; one orange frame glides to the chosen pack. */
import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { Plus } from '../../icons';
import { glide, PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { Text } from '../ui/Text';
import { PackCard } from './PackCard';
import { isPackFull, MAX_STICKERS_PER_PACK } from './packLimits';
import { PACK_PADDING } from './saveFlowLayout';

const NEW_WIDTH = 112;
const FRAME = 3;

interface PackStripProps {
  packs: StickerPackInfo[];
  selectedPackId: string | null;
  /** Pack that takes the sticker even when full. */
  ownPackId: string | null;
  /** Name of the pack that will be made, when none has room; shown first and chosen. */
  newName: string | null;
  mosaic: number;
  onPick: (packId: string) => void;
  onNewPack: () => void;
}

export function PackStrip({ packs, selectedPackId, ownPackId, newName, mosaic, onPick, onNewPack }: PackStripProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const cardWidth = mosaic + 2 * PACK_PADDING;
  const step = cardWidth + Space.sm;
  const index = newName ? 0 : packs.findIndex((p) => p.identifier === selectedPackId);

  const x = useSharedValue(Math.max(0, index) * step);
  const shown = useSharedValue(index >= 0 ? 1 : 0);
  useEffect(() => {
    if (index < 0) {
      shown.set(0);
      return;
    }
    // Back after a search: appear in place instead of flying in from the old one.
    const jump = reduceMotion || shown.get() === 0;
    x.set(jump ? index * step : glide(index * step));
    shown.set(1);
    // A bit of the pack before stays visible, so it is clear the row goes on.
    scroll.current?.scrollTo({ x: Math.max(0, index * step - Space.xl), animated: !reduceMotion });
  }, [index, step, reduceMotion, x, shown]);
  const frame = useAnimatedStyle(() => ({ opacity: shown.get(), transform: [{ translateX: x.get() }] }));

  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={styles.bleed}
      contentContainerStyle={styles.row}
    >
      <View style={styles.packs}>
        {newName && <PackCard name={newName} subtitle="neu" stickers={[]} mosaic={mosaic} selected />}
        {packs.map((p) => {
          const full = isPackFull(p) && p.identifier !== ownPackId;
          const count = `${p.realStickerCount} von ${MAX_STICKERS_PER_PACK}`;
          return (
            <PackCard
              key={p.identifier}
              name={p.name}
              subtitle={full ? `Voll · ${count}` : count}
              stickers={p.stickers}
              mosaic={mosaic}
              selected={!newName && p.identifier === selectedPackId}
              dimmed={full}
              onPress={() => onPick(p.identifier)}
            />
          );
        })}
        <Animated.View
          pointerEvents="none"
          style={[styles.frame, { width: cardWidth, borderColor: colors.selection }, frame]}
        />
      </View>
      <PressableScale
        onPress={onNewPack}
        pressedScale={Motion.pressScaleDeep}
        accessibilityRole="button"
        accessibilityLabel="Neues Pack"
        style={[styles.newCard, { borderColor: colors.handle }]}
      >
        <Plus size={22} color={colors.textSecondary} weight="bold" />
        <Text style={[styles.newText, { color: colors.textSecondary }]}>Neues Pack</Text>
      </PressableScale>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Runs to the edges of the card while the first pack lines up with the other rows.
  bleed: { marginHorizontal: -Space.lg, flexGrow: 0 },
  row: { paddingHorizontal: Space.lg, gap: Space.sm },
  packs: { flexDirection: 'row', gap: Space.sm },
  frame: { position: 'absolute', left: 0, top: 0, bottom: 0, borderWidth: FRAME, borderRadius: Radii.xl },
  newCard: {
    width: NEW_WIDTH,
    borderRadius: Radii.xl,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  newText: { fontFamily: Fonts.semibold, fontSize: FontSize.body },
});
