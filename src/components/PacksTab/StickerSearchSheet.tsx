import React, { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text, TextInput } from '../ui/Text';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, GridLayout, gridTileRadius, Radii, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { BottomSheet, SheetModal, StickerTile } from '../ui';
import { searchStickers } from './stickerSearch';

interface StickerSearchSheetProps {
  visible: boolean;
  packs: StickerPackInfo[];
  onOpenSticker: (packId: string, fileName: string) => void;
  onClose: () => void;
}

const COLUMNS = 4;
/** Sheets never scroll: at most three rows of hits, then a hint to search more exactly. */
const MAX_HITS = COLUMNS * 3;

/** Search over all packs by emoji word (e.g. "müde" → 😴), emoji or pack name. */
export const StickerSearchSheet: React.FC<StickerSearchSheetProps> = ({ visible, onClose, ...rest }) => (
  <SheetModal visible={visible} onClose={onClose} avoidKeyboard>
    {visible && <SearchBody onClose={onClose} {...rest} />}
  </SheetModal>
);

function SearchBody({ packs, onOpenSticker, onClose }: Omit<StickerSearchSheetProps, 'visible'>) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const hits = searchStickers(packs, query);
  const tile = Math.floor((width - Space.lg * 2 - GridLayout.gap * (COLUMNS - 1)) / COLUMNS);
  const tileRadius = gridTileRadius(COLUMNS);
  const shown = hits.slice(0, MAX_HITS);

  return (
    <BottomSheet onDismiss={onClose}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>Sticker suchen</Text>
      <View style={[styles.field, { backgroundColor: colors.card, borderColor: colors.accent }]}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          autoFocus
          placeholder="z. B. lol, müde, 🔥 oder ein Pack-Name"
          placeholderTextColor={colors.textSecondary}
          returnKeyType="search"
          style={[styles.input, { color: colors.textPrimary }]}
        />
      </View>
      {query.trim().length > 0 ? (
        <Text style={[styles.count, { color: colors.textSecondary }]}>
          {hits.length === 0 ? 'Nichts gefunden.' : hits.length === 1 ? '1 Sticker' : `${hits.length} Sticker`}
          {hits.length > MAX_HITS ? ' · genauer suchen für mehr' : ''}
        </Text>
      ) : null}
      {shown.length > 0 ? (
        <View style={styles.grid}>
          {shown.map((h) => (
            <StickerTile
              key={`${h.pack.identifier}/${h.sticker.fileName}`}
              uri={`${h.sticker.fileUri}?v=${h.sticker.createdAt}`}
              size={tile}
              radius={tileRadius}
              hasSound={h.sticker.hasSound}
              accessibilityLabel={`Sticker aus ${h.pack.name}`}
              onPress={() => {
                onClose();
                onOpenSticker(h.pack.identifier, h.sticker.fileName);
              }}
            />
          ))}
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  field: { borderWidth: 2, borderRadius: Radii.lg, paddingHorizontal: Space.md },
  input: { fontFamily: Fonts.medium, fontSize: FontSize.lg, paddingVertical: Space.sm },
  count: { fontFamily: Fonts.medium, fontSize: FontSize.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GridLayout.gap },
});
