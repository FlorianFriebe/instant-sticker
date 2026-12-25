import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { ArrowsLeftRight, CaretRight, Plus, Stack } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Colors, Fonts, FontSize, Radii, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { stickerStillUri } from '../PacksTab/stickerUri';
import { BottomSheet, Button } from '../ui';
import { MAX_STICKERS_PER_PACK } from './packLimits';

interface PackFullSheetProps {
  pack: StickerPackInfo;
  /** Suggested follow-up pack, e.g. "Montag-Mood 2". */
  newPackName: string;
  /** Pack that still has room; offered instead of a new one. */
  nextPack: StickerPackInfo | null;
  onReplace: (fileName: string) => void;
  /** Goes on in `nextPack`, or in a new pack. */
  onNewPack: () => void;
  onOtherPack: () => void;
}

type Choice = 'replace' | 'new';

const COLS = 6;
const GAP = 6;

/** "Pack voll": replace one sticker, start a follow-up pack, or pick another pack. */
export const PackFullSheet: React.FC<PackFullSheetProps> = ({
  pack,
  newPackName,
  nextPack,
  onReplace,
  onNewPack,
  onOtherPack,
}) => {
  const { colors } = useTheme();
  const [choice, setChoice] = useState<Choice>('replace');
  const [picked, setPicked] = useState<string | null>(null);
  const [gridW, setGridW] = useState(0);
  const tile = gridW > 0 ? (gridW - GAP * (COLS - 1)) / COLS : 0;
  const stickers = pack.stickers.filter((s) => !s.isPlaceholder);

  const option = (active: boolean) => [
    styles.option,
    { backgroundColor: colors.segment, borderColor: active ? colors.accent : 'transparent' },
  ];

  return (
    <BottomSheet onDismiss={onOtherPack}>
      <View style={styles.head}>
        <View style={styles.headIcon}>
          <Stack size={24} color={colors.accent} />
        </View>
        <View style={styles.headText}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>„{pack.name}“ ist voll</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            WhatsApp erlaubt {MAX_STICKERS_PER_PACK} Sticker pro Pack.
          </Text>
        </View>
      </View>

      <Pressable
        onPress={() => setChoice('replace')}
        accessibilityRole="radio"
        accessibilityState={{ checked: choice === 'replace' }}
        style={option(choice === 'replace')}
      >
        <View style={styles.optionHead}>
          <Text style={[styles.optionTitle, { color: colors.textPrimary }]}>Einen Sticker ersetzen</Text>
          <Text style={[styles.small, { color: colors.textSecondary }]}>
            {picked ? '1 gewählt' : 'Tippe einen an'}
          </Text>
        </View>
        <View style={styles.grid} onLayout={(e) => setGridW(e.nativeEvent.layout.width)}>
          {stickers.map((s, index) => {
            const on = picked === s.fileName;
            return (
              <Pressable
                key={s.fileName}
                onPress={() => {
                  setChoice('replace');
                  setPicked(s.fileName);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Sticker ${index + 1} ersetzen`}
                accessibilityState={{ selected: on }}
                style={[
                  styles.tile,
                  { width: tile, height: tile, backgroundColor: colors.thumb },
                  on && { borderColor: colors.accent, borderWidth: 3 },
                ]}
              >
                <Image source={{ uri: stickerStillUri(s) }} style={styles.tileImg} />
                {on ? (
                  <View style={[styles.badge, { backgroundColor: colors.accent }]}>
                    <ArrowsLeftRight size={10} color={colors.accentOn} weight="bold" />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </Pressable>

      <Pressable
        onPress={() => setChoice('new')}
        accessibilityRole="radio"
        accessibilityState={{ checked: choice === 'new' }}
        style={option(choice === 'new')}
      >
        <View style={styles.row}>
          <View style={[styles.rowIcon, { backgroundColor: colors.card }]}>
            {nextPack ? (
              <Stack size={20} color={colors.textPrimary} />
            ) : (
              <Plus size={20} color={colors.textPrimary} />
            )}
          </View>
          <View style={styles.headText}>
            <Text style={[styles.optionTitle, { color: colors.textPrimary }]}>
              {nextPack ? `Weiter in „${nextPack.name}“` : `Neues Pack „${newPackName}“`}
            </Text>
            <Text style={[styles.small, { color: colors.textSecondary }]}>
              {nextPack
                ? `${nextPack.realStickerCount} von ${MAX_STICKERS_PER_PACK} belegt`
                : 'Gleicher Stil, startet mit diesem Sticker'}
            </Text>
          </View>
        </View>
      </Pressable>

      <Pressable onPress={onOtherPack} style={option(false)} accessibilityRole="button">
        <View style={styles.row}>
          <View style={[styles.rowIcon, { backgroundColor: colors.card }]}>
            <ArrowsLeftRight size={20} color={colors.textPrimary} />
          </View>
          <Text style={[styles.optionTitle, styles.grow, { color: colors.textPrimary }]}>
            Anderes Pack wählen
          </Text>
          <CaretRight size={18} color={colors.textSecondary} />
        </View>
      </Pressable>

      {choice === 'replace' ? (
        <Button
          label="Ersetzen"
          disabled={!picked}
          onPress={() => picked && onReplace(picked)}
        />
      ) : (
        <Button
          label={nextPack ? `In „${nextPack.name}“ speichern` : 'Pack anlegen und speichern'}
          onPress={onNewPack}
        />
      )}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  headIcon: {
    width: 48,
    height: 48,
    borderRadius: Radii.pill,
    backgroundColor: Colors.accentSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headText: { flex: 1, gap: Space.xxs },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.body },
  option: { padding: Space.md + 2, borderRadius: Radii.xl, borderWidth: 2, gap: Space.sm + 2 },
  optionHead: { flexDirection: 'row', alignItems: 'center', gap: Space.sm + 2 },
  optionTitle: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  small: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  grow: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  tile: { borderRadius: Radii.sm + 2, overflow: 'visible' },
  tileImg: { width: '100%', height: '100%', borderRadius: Radii.sm },
  badge: {
    position: 'absolute',
    right: -4,
    top: -4,
    width: 18,
    height: 18,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: Radii.md + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
