/**
 * "Alle Sticker" in the Packs tab: every sticker of every pack in one grid, with search,
 * favourites, recently opened and GIF / picture filters; long press selects for "Favorit" and
 * "In Pack kopieren" (copies stay independent of each other).
 */
import React from 'react';
import { FlatList, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Heart } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import { stickerStillUri } from '../PacksTab/stickerUri';
import { StickerTile } from '../ui';
import { Text, TextInput } from '../ui/Text';
import { AllStickersBar } from './AllStickersBar';
import type { DuplicateStickerGroup, StickerEntry } from './allStickers';
import { DuplicateGroupCard } from './DuplicateGroupCard';
import { LibraryFilters } from './LibraryFilters';
import { CopyPickSheet } from './CopyPickSheet';
import { useAllStickers } from './useAllStickers';

/** Tiles per row on a phone; wider windows get more, never smaller than on a phone. */
const MIN_COLUMNS = 4;
const TILE_TARGET = 88;
const HEART = 14;

interface AllStickersViewProps {
  packs: StickerPackInfo[];
  /** The "Packs | Alle Sticker" switch, drawn above the search. */
  viewSwitch: React.ReactNode;
  onOpenSticker: (packId: string, fileName: string) => void;
  onRefresh: () => Promise<void> | void;
  showToast: (message: string) => void;
}

export const AllStickersView: React.FC<AllStickersViewProps> = ({ packs, viewSwitch, onOpenSticker, onRefresh, showToast }) => {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const s = useAllStickers({ packs, onRefresh, showToast });
  const inner = width - Space.lg * 2;
  const columns = Math.max(MIN_COLUMNS, Math.floor(inner / TILE_TARGET));
  const tile = Math.floor((inner - Space.sm * (columns - 1)) / columns);
  const favorites = new Set(s.favorites);
  const grouped = s.filter === 'duplicates';

  const empty =
    s.filter === 'favorites'
      ? 'Noch keine Favoriten. Halte einen Sticker gedrückt und tippe auf „Favorit“.'
      : s.filter === 'recent'
        ? 'Hier landen Sticker, die du groß angesehen hast.'
        : s.query.trim()
          ? 'Nichts gefunden.'
          : 'Noch keine Sticker.';

  return (
    <View style={styles.root}>
      <FlatList<StickerEntry | DuplicateStickerGroup>
        key={grouped ? 'duplicates' : columns}
        data={grouped ? s.groups : s.shown}
        numColumns={grouped ? 1 : columns}
        keyExtractor={(e) => e.key}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        columnWrapperStyle={grouped ? undefined : styles.row}
        ListHeaderComponent={
          <View style={styles.head}>
            {viewSwitch}
            <View style={[styles.field, { backgroundColor: colors.card }]}>
              <TextInput
                value={s.query}
                onChangeText={s.setQuery}
                placeholder="Suchen: lol, müde, 🔥 oder ein Pack-Name"
                placeholderTextColor={colors.textSecondary}
                returnKeyType="search"
                style={[styles.input, { color: colors.textPrimary }]}
              />
            </View>
            <LibraryFilters filter={s.filter} hasDuplicates={s.hasDuplicates} onSelect={s.setFilter} />
          </View>
        }
        ListEmptyComponent={<Text style={[styles.empty, { color: colors.textSecondary }]}>{empty}</Text>}
        renderItem={({ item, index }) => 'members' in item ? (
          <DuplicateGroupCard group={item} busy={s.busy} hint={index === 0} onDelete={(group, keep) => void s.removeCopies(group, keep)} />
        ) : (
          <StickerTile
            uri={stickerStillUri(item.sticker)}
            size={tile}
            selected={s.selecting ? s.selected.includes(item.key) : undefined}
            accessibilityLabel={`Sticker aus ${item.pack.name}`}
            onPress={() => (s.selecting ? s.toggle(item.key) : onOpenSticker(item.pack.identifier, item.sticker.fileName))}
            onLongPress={() => s.toggle(item.key)}
          >
            {favorites.has(item.key) ? (
              <View style={styles.heart} pointerEvents="none">
                <Heart size={HEART} color={colors.accent} weight="fill" />
              </View>
            ) : null}
          </StickerTile>
        )}
      />
      {s.selecting ? (
        <View style={styles.bar}>
          <AllStickersBar
            busy={s.busy}
            allFavorite={s.allFavorite}
            onFavorite={s.favorite}
            onCopy={s.startCopy}
            onDone={s.clear}
          />
        </View>
      ) : null}
      <CopyPickSheet
        visible={s.copyOpen}
        count={s.count}
        targets={s.targets}
        busy={s.busy}
        onPick={(p) => void s.copyTo(p)}
        onClose={s.closeCopy}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: Space.lg, paddingBottom: BOTTOM_NAV_SPACE + Space.xl, gap: Space.sm },
  row: { gap: Space.sm },
  head: { gap: Space.md, paddingTop: Space.md, paddingBottom: Space.sm },
  field: { borderRadius: Radii.lg, paddingHorizontal: Space.md },
  input: { fontFamily: Fonts.medium, fontSize: FontSize.md, paddingVertical: Space.sm },
  empty: { fontFamily: Fonts.regular, fontSize: FontSize.md, textAlign: 'center', paddingVertical: Space.xl },
  heart: { position: 'absolute', top: Space.xs, right: Space.xs },
  bar: { position: 'absolute', left: Space.lg, right: Space.lg, bottom: BOTTOM_NAV_SPACE + Space.sm },
});
