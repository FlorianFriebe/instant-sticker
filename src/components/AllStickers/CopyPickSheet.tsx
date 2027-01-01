/** "In Pack kopieren" from "Alle Sticker": pick the pack of the same kind that gets copies. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CaretRight } from '../../icons';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { MAX_STICKERS_PER_PACK } from '../PreviewExportModal/packLimits';
import { BottomSheet, SheetModal } from '../ui';
import { Text } from '../ui/Text';

interface CopyPickSheetProps {
  visible: boolean;
  count: number;
  targets: StickerPackInfo[];
  busy: boolean;
  onPick: (target: StickerPackInfo) => void;
  onClose: () => void;
}

export const CopyPickSheet: React.FC<CopyPickSheetProps> = ({ visible, count, targets, busy, onPick, onClose }) => {
  const { colors } = useTheme();
  return (
    <SheetModal visible={visible} onClose={onClose}>
      <BottomSheet onDismiss={onClose}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>
          {count === 1 ? 'Sticker' : `${count} Sticker`} kopieren
        </Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          In welches Pack? Jede Kopie lässt sich dort für sich ändern.
        </Text>
        {targets.map((p) => {
          const fits = MAX_STICKERS_PER_PACK - p.realStickerCount >= count;
          return (
            <PressableScale
              key={p.identifier}
              onPress={() => onPick(p)}
              disabled={!fits || busy}
              accessibilityRole="button"
              style={[styles.row, { backgroundColor: colors.segment, opacity: fits ? 1 : 0.45 }]}
            >
              <View style={styles.grow}>
                <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>{p.name}</Text>
                <Text style={[styles.small, { color: colors.textSecondary }]}>
                  {fits ? `${p.realStickerCount} Sticker` : `Voll (${p.realStickerCount} von ${MAX_STICKERS_PER_PACK})`}
                </Text>
              </View>
              <CaretRight size={18} color={colors.textSecondary} weight="bold" />
            </PressableScale>
          );
        })}
      </BottomSheet>
    </SheetModal>
  );
};

const styles = StyleSheet.create({
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.body },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md, padding: Space.md, borderRadius: Radii.xl },
  grow: { flex: 1, gap: Space.xxs },
  rowTitle: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  small: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
});
