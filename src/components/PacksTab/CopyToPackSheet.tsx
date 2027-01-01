import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { CaretRight, Plus } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { MAX_STICKERS_PER_PACK, nextPackName } from '../PreviewExportModal/packLimits';
import { targetPack } from '../PreviewExportModal/targetPack';
import { BottomSheet, SegmentedTabs, SheetModal } from '../ui';
import { PressableScale } from '../../motion';

interface CopyToPackSheetProps {
  pack: StickerPackInfo;
  packs: StickerPackInfo[];
  /** Stickers to copy; null hides the sheet. */
  fileNames: string[] | null;
  busy: boolean;
  /** `move`: the stickers leave this pack afterwards. */
  onPick: (target: StickerPackInfo, move: boolean) => void;
  /** "Neues Pack": a new pack with this name gets the stickers (with move: splits the pack). */
  onPickNew: (name: string, move: boolean) => void;
  onClose: () => void;
}

type CopyMode = 'copy' | 'move';

/**
 * "Kopieren": pick the pack that gets the stickers, or a new one; "Verschieben" takes them
 * out of this pack (into a new pack that splits it).
 */
export const CopyToPackSheet: React.FC<CopyToPackSheetProps> = ({
  pack,
  packs,
  fileNames,
  busy,
  onPick,
  onPickNew,
  onClose,
}) => {
  const { colors } = useTheme();
  const [mode, setMode] = useState<CopyMode>('copy');
  const move = mode === 'move';
  const count = fileNames?.length ?? 0;
  const newName = nextPackName(
    pack.name,
    packs.map((p) => p.name)
  );
  const targets = packs.filter((p) => p.identifier !== pack.identifier && p.animated === pack.animated);
  // The follow-up or last used pack with room for all of them stands first.
  const suggested = targetPack(packs, {
    animated: pack.animated,
    preferredId: pack.identifier,
    excludeId: pack.identifier,
    count,
  });
  const others = targets.filter((p) => p !== suggested);
  const row = (p: StickerPackInfo) => {
    const free = MAX_STICKERS_PER_PACK - p.realStickerCount;
    const fits = free >= count;
    return (
      <PressableScale
        key={p.identifier}
        onPress={() => onPick(p, move)}
        disabled={!fits || busy}
        accessibilityRole="button"
        style={[
          styles.row,
          { backgroundColor: colors.segment, opacity: !fits ? 0.45 : 1 },
        ]}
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
  };

  return (
    <SheetModal visible={fileNames != null} onClose={onClose}>
      <BottomSheet onDismiss={onClose}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>
          {count === 1 ? 'Sticker' : `${count} Sticker`} {move ? 'verschieben' : 'kopieren'}
        </Text>
        <SegmentedTabs<CopyMode>
          height={36}
          options={[
            { value: 'copy', label: 'Kopieren' },
            { value: 'move', label: 'Verschieben' },
          ]}
          value={mode}
          onChange={setMode}
        />
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          {move ? `In welches Pack? Wird aus „${pack.name}“ entfernt.` : `In welches Pack? Bleibt auch in „${pack.name}“.`}
        </Text>
        {suggested ? row(suggested) : null}
        <PressableScale
          onPress={() => onPickNew(newName, move)}
          disabled={busy}
          accessibilityRole="button"
          style={[styles.row, { backgroundColor: colors.segment }]}
        >
          <View style={styles.grow}>
            <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Neues Pack</Text>
            <Text style={[styles.small, { color: colors.textSecondary }]}>„{newName}“</Text>
          </View>
          <Plus size={18} color={colors.textSecondary} weight="bold" />
        </PressableScale>
        {others.map(row)}
      </BottomSheet>
    </SheetModal>
  );
};

const styles = StyleSheet.create({
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.body },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.md,
    borderRadius: Radii.xl,
  },
  grow: { flex: 1, gap: Space.xxs },
  rowTitle: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  small: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
});
