/** "Text → Sticker": emoji categories with a search button in front, and the emoji grid. */
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../ui/Text';
import { MagnifyingGlass, X } from '../../../icons';
import { PressableScale } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space } from '../../../theme';
import { EditorButton } from '../../ui';
import { MAX_MEME_TEXTS } from '../editorOptions';
import { cellsPerRow, toRows } from './gridRows';
import {
  ALL_EMOJIS,
  EMOJI_GROUPS,
  emojisInGroup,
  RECENT_EMOJIS_KEY,
  rememberEmoji,
  searchEmojis,
} from './emojiSearch';

interface StickerSearchProps {
  canAdd: boolean;
  onAdd: (emoji: string) => void;
}

/** Emoji cell; the grid fills the rest of the fixed tab height and scrolls up and down inside it. */
const CELL = 44;
const ICON = 16;
type Category = 'recent' | number;

/**
 * "Text → Sticker": search every emoji by German words ("katze", "herz rot") or
 * browse the categories; a tap puts it on the sticker as a movable layer.
 */
export const StickerSearch: React.FC<StickerSearchProps> = ({ canAdd, onAdd }) => {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  const [category, setCategory] = useState<Category>(0);
  const [width, setWidth] = useState(0);
  const perRow = cellsPerRow(width, CELL);
  /** The lens turns the category row into the search field. */
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    WaStickerBridge.getAppValue(RECENT_EMOJIS_KEY)
      .then((raw) => {
        const list = raw ? (JSON.parse(raw) as unknown) : [];
        if (Array.isArray(list) && list.length > 0) {
          setRecent(list.filter((e): e is string => typeof e === 'string'));
          setCategory('recent');
        }
      })
      .catch(() => {});
  }, []);

  const results = useMemo(() => {
    if (query.trim()) return searchEmojis(query);
    if (category === 'recent') return ALL_EMOJIS.filter((e) => recent.includes(e.emoji)).sort(
      (a, b) => recent.indexOf(a.emoji) - recent.indexOf(b.emoji)
    );
    return emojisInGroup(category);
  }, [query, category, recent]);

  const add = (emoji: string) => {
    if (!canAdd) return;
    onAdd(emoji);
    const next = rememberEmoji(recent, emoji);
    setRecent(next);
    WaStickerBridge.setAppValue(RECENT_EMOJIS_KEY, JSON.stringify(next)).catch(() => {});
  };

  const chips: { key: Category; label: string }[] = [
    ...(recent.length > 0 ? [{ key: 'recent' as const, label: 'Zuletzt' }] : []),
    ...EMOJI_GROUPS.map((g) => ({ key: g.group, label: g.label })),
  ];
  const searching = query.trim().length > 0;

  return (
    <View style={styles.stack}>
      {searchOpen ? (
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
              setSearchOpen(false);
            }}
          />
        </View>
      ) : (
        <ScrollView
          horizontal
          // Only as tall as the chips (a ScrollView grows by default and pushed the grid down).
          style={styles.chipStrip}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          <EditorButton
            square
            accessibilityLabel="Sticker suchen"
            icon={(c) => <MagnifyingGlass size={ICON} color={c} weight="bold" />}
            onPress={() => setSearchOpen(true)}
          />
          {chips.map((c) => (
            <EditorButton
              key={String(c.key)}
              label={c.label}
              grow={false}
              selected={c.key === category}
              onPress={() => setCategory(c.key)}
            />
          ))}
        </ScrollView>
      )}
      {searching ? (
        <Text style={[styles.count, { color: colors.textSecondary }]}>
          {results.length === 0 ? 'Nichts gefunden. Anderes Wort probieren?' : `${results.length} Treffer`}
        </Text>
      ) : null}

      {/* Decided exception (2026-12-09): the emoji list scrolls inside the fixed tab height. */}
      {/* eslint-disable-next-line sheets/sheet-no-scroll */}
      <FlatList
        data={toRows(results, perRow)}
        keyExtractor={(row) => row[0]?.emoji ?? ''}
        showsVerticalScrollIndicator
        keyboardShouldPersistTaps="handled"
        style={styles.grid}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        renderItem={({ item: row }) => (
          <View style={styles.row}>
            {row.map((e) => (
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
          </View>
        )}
      />
      {!canAdd ? (
        <Text style={[styles.count, { color: colors.textSecondary }]}>{`Höchstens ${MAX_MEME_TEXTS} Texte und Sticker pro Sticker.`}</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { flex: 1, gap: Control.rowGap },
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
  chipStrip: { flexGrow: 0, flexShrink: 0 },
  chips: { gap: Control.gap },
  count: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  // At least the two rows it had before (tablet side panel has no fixed height).
  grid: { flex: 1, minHeight: CELL * 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  cell: { width: CELL, height: CELL, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: FontSize.xl },
});
