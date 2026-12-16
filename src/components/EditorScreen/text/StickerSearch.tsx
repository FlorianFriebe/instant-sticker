/**
 * "Text → Sticker" in keyboard style: the emoji grid on top (all categories one after another),
 * the bar below with source, lens and category icons; the lens turns the bar into the search field.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../ui/Text';
import {
  Airplane, ClockCounterClockwise, Flag, Hamburger, Hand, Hash, Lightbulb, MagnifyingGlass, PawPrint, Smiley,
  SoccerBall, X, type Icon,
} from '../../../icons';
import { PressableScale } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space, StickerGridLayout } from '../../../theme';
import { EditorButton } from '../../ui';
import { MAX_MEME_TEXTS } from '../editorOptions';
import { cellsPerRow, sectionRows, type SectionRow } from './gridRows';
import { useMissingEmojis } from './useMissingEmojis';
import { StickerBar, StickerBarLine } from './StickerBar';
import {
  ALL_EMOJIS, EMOJI_GROUPS, emojisInGroup, RECENT_EMOJIS_KEY, rememberEmoji, searchEmojis, type EmojiEntry,
} from './emojiSearch';

interface StickerSearchProps {
  canAdd: boolean;
  onAdd: (emoji: string) => void;
  /** Source buttons for the bar (`StickerSources`). */
  sources: React.ReactNode;
  searchOpen: boolean;
  onSearchOpen: (open: boolean) => void;
}

const ICON = 16;
type Category = 'recent' | number;
type Row = SectionRow<Category, EmojiEntry>;

/** Category icon per emoji group (`EMOJI_GROUPS`). */
const GROUP_ICONS: Record<number, Icon> = {
  0: Smiley, 1: Hand, 3: PawPrint, 4: Hamburger, 6: SoccerBall, 5: Airplane, 7: Lightbulb, 8: Hash, 9: Flag,
};
const VIEWABILITY = { itemVisiblePercentThreshold: 60 };

/**
 * Search every emoji by German words ("katze", "herz rot") or browse the categories;
 * a tap puts it on the sticker as a movable layer.
 */
export const StickerSearch: React.FC<StickerSearchProps> = ({ canAdd, onAdd, sources, searchOpen, onSearchOpen }) => {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  const [active, setActive] = useState<Category>(0);
  const [width, setWidth] = useState(0);
  const list = useRef<FlatList<Row>>(null);
  const perRow = cellsPerRow(width, StickerGridLayout.minCell);
  const missing = useMissingEmojis();

  useEffect(() => {
    WaStickerBridge.getAppValue(RECENT_EMOJIS_KEY)
      .then((raw) => {
        const parsed = raw ? (JSON.parse(raw) as unknown) : [];
        if (Array.isArray(parsed)) setRecent(parsed.filter((e): e is string => typeof e === 'string'));
      })
      .catch(() => {});
  }, []);

  const searching = query.trim().length > 0;
  const { rows, firstRow } = useMemo(() => {
    // #280: emojis the phone's font cannot draw (a box) never show up.
    const shown = (l: EmojiEntry[]) => (missing.size === 0 ? l : l.filter((e) => !missing.has(e.emoji)));
    if (searching) return sectionRows<Category, EmojiEntry>([{ key: 0, items: shown(searchEmojis(query)) }], perRow);
    const recentEntries = shown(ALL_EMOJIS.filter((e) => recent.includes(e.emoji))).sort(
      (a, b) => recent.indexOf(a.emoji) - recent.indexOf(b.emoji)
    );
    return sectionRows<Category, EmojiEntry>(
      [
        { key: 'recent', items: recentEntries, maxRows: 1 },
        ...EMOJI_GROUPS.map((g) => ({ key: g.group, items: shown(emojisInGroup(g.group)) })),
      ],
      perRow
    );
  }, [searching, query, recent, perRow, missing]);

  const add = (emoji: string) => {
    if (!canAdd) return;
    onAdd(emoji);
    const next = rememberEmoji(recent, emoji);
    setRecent(next);
    WaStickerBridge.setAppValue(RECENT_EMOJIS_KEY, JSON.stringify(next)).catch(() => {});
  };

  const jump = (key: Category) => {
    setActive(key);
    const index = firstRow.get(key);
    if (index !== undefined) list.current?.scrollToIndex({ index, animated: false });
  };
  // While scrolling, the mark in the bar follows the category at the top of the grid
  // (not for search results). FlatList wants the same callback for its whole life.
  const searchingRef = useRef(searching);
  useEffect(() => {
    searchingRef.current = searching;
  }, [searching]);
  const onViewable = useCallback(({ viewableItems }: { viewableItems: { item: Row }[] }) => {
    const top = viewableItems[0]?.item;
    if (top && !searchingRef.current) setActive(top.section);
  }, []);

  const categories: { key: Category; label: string; Glyph: Icon }[] = [
    ...(recent.length > 0 ? [{ key: 'recent' as const, label: 'Zuletzt', Glyph: ClockCounterClockwise }] : []),
    ...EMOJI_GROUPS.map((g) => ({ key: g.group, label: g.label, Glyph: GROUP_ICONS[g.group] ?? Smiley })),
  ];

  return (
    <View style={styles.stack}>
      {/* Decided exception (2026-12-09): the emoji list scrolls inside the fixed tab height. */}
      {/* eslint-disable-next-line sheets/sheet-no-scroll */}
      <FlatList
        ref={list}
        data={rows}
        keyExtractor={(row) => `${row.section}-${row.items[0]?.emoji ?? ''}`}
        getItemLayout={(_, index) => ({ length: StickerGridLayout.rowHeight, offset: StickerGridLayout.rowHeight * index, index })}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={VIEWABILITY}
        showsVerticalScrollIndicator
        keyboardShouldPersistTaps="handled"
        style={styles.grid}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        ListHeaderComponent={!canAdd ? (
          <Text style={[styles.note, { color: colors.textSecondary }]}>{`Höchstens ${MAX_MEME_TEXTS} Texte und Sticker pro Sticker.`}</Text>
        ) : undefined}
        ListEmptyComponent={searching ? (
          <Text style={[styles.note, { color: colors.textSecondary }]}>Nichts gefunden. Anderes Wort probieren?</Text>
        ) : undefined}
        renderItem={({ item: row }) => (
          <View style={styles.row}>
            {row.items.map((e) => (
              <PressableScale
                key={e.emoji}
                onPress={() => add(e.emoji)}
                disabled={!canAdd}
                accessibilityRole="button"
                accessibilityLabel={`${e.words[0] ?? 'Emoji'} einfügen`}
                style={[styles.cell, { opacity: canAdd ? 1 : 0.4 }]}
              >
                <Text style={styles.emoji}>{e.emoji}</Text>
              </PressableScale>
            ))}
            {/* Keep the cells of a short last row as wide as the others. */}
            {Array.from({ length: perRow - row.items.length }, (_, i) => <View key={i} style={styles.cell} />)}
          </View>
        )}
      />
      {searchOpen ? (
        <View style={styles.searchWrap}>
          <StickerBarLine />
          <View style={styles.searchRow}>
            <View style={[styles.search, { backgroundColor: colors.sheet, borderColor: colors.selection }]}>
              <MagnifyingGlass size={ICON} color={colors.textSecondary} weight="bold" />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Sticker suchen, z. B. Katze"
                placeholderTextColor={colors.textSecondary}
                autoCorrect={false}
                autoFocus
                returnKeyType="search"
                accessibilityLabel="Sticker suchen"
                style={[styles.input, { color: colors.textPrimary }]}
              />
            </View>
            <EditorButton
              square
              accessibilityLabel="Suche schließen"
              icon={(c) => <X size={ICON} color={c} weight="bold" />}
              onPress={() => {
                setQuery('');
                onSearchOpen(false);
              }}
            />
          </View>
        </View>
      ) : (
        <StickerBar sources={sources} onSearch={() => onSearchOpen(true)}>
          <ScrollView
            horizontal
            style={styles.categories}
            contentContainerStyle={styles.categoryRow}
            showsHorizontalScrollIndicator={false}
          >
            {categories.map(({ key, label, Glyph }) => {
              const on = key === active;
              return (
                <PressableScale
                  key={String(key)}
                  onPress={() => jump(key)}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  accessibilityState={{ selected: on }}
                  style={styles.category}
                >
                  <Glyph size={StickerGridLayout.categoryIcon} color={on ? colors.accent : colors.textSecondary} weight={on ? 'fill' : 'bold'} />
                </PressableScale>
              );
            })}
          </ScrollView>
        </StickerBar>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { flex: 1, gap: Control.gap },
  // At least two rows (tablet side panel has no fixed height).
  grid: { flex: 1, minHeight: StickerGridLayout.rowHeight * 2 },
  row: { flexDirection: 'row', height: StickerGridLayout.rowHeight },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: StickerGridLayout.emoji, lineHeight: StickerGridLayout.rowHeight },
  note: { fontFamily: Fonts.regular, fontSize: FontSize.sm, paddingVertical: Space.xs },
  searchWrap: { gap: Control.gap },
  searchRow: { flexDirection: 'row', gap: Control.gap },
  search: {
    flex: 1,
    height: Control.height,
    borderRadius: Radii.control,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.md,
  },
  input: { flex: 1, padding: 0, fontFamily: Fonts.medium, fontSize: FontSize.md },
  categories: { flex: 1 },
  // Spread evenly over the rest of the row; scroll sideways only when they do not fit.
  categoryRow: { flexGrow: 1 },
  category: { flex: 1, minWidth: StickerGridLayout.minCategory, height: Control.height, alignItems: 'center', justifyContent: 'center' },
});
