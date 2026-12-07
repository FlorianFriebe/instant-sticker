import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../ui/Text';
import { MagnifyingGlass, X } from '../../../icons';
import { PressableScale } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import {
  ALL_EMOJIS,
  EMOJI_GROUPS,
  emojisInGroup,
  RECENT_EMOJIS_KEY,
  rememberEmoji,
  searchEmojis,
  type EmojiEntry,
} from './emojiSearch';

interface StickerSearchProps {
  canAdd: boolean;
  onAdd: (emoji: string) => void;
}

/** Rows of the result grid; it scrolls sideways, never up and down (sheets grow, they don't scroll). */
const ROWS = 4;
const CELL = 44;
const SEARCH_HEIGHT = 40;
const CHIP_HEIGHT = 30;
const ICON = 16;
type Category = 'recent' | number;

/** Splits a list into columns of ROWS for the sideways grid. */
function columns(list: EmojiEntry[]): EmojiEntry[][] {
  const out: EmojiEntry[][] = [];
  for (let i = 0; i < list.length; i += ROWS) out.push(list.slice(i, i + ROWS));
  return out;
}

/**
 * "Text → Sticker": search every emoji by German words ("katze", "herz rot") or
 * browse the categories; a tap puts it on the sticker as a movable layer.
 */
export const StickerSearch: React.FC<StickerSearchProps> = ({ canAdd, onAdd }) => {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  const [category, setCategory] = useState<Category>(0);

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
      <View style={[styles.search, { backgroundColor: colors.segment }]}>
        <MagnifyingGlass size={ICON} color={colors.textSecondary} weight="bold" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Sticker suchen, z. B. Katze"
          placeholderTextColor={colors.textSecondary}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Sticker suchen"
          style={[styles.input, { color: colors.textPrimary }]}
        />
        {searching ? (
          <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Suche leeren" hitSlop={8}>
            <X size={ICON} color={colors.textSecondary} weight="bold" />
          </Pressable>
        ) : null}
      </View>

      {searching ? (
        <Text style={[styles.count, { color: colors.textSecondary }]}>
          {results.length === 0 ? 'Nichts gefunden. Anderes Wort probieren?' : `${results.length} Treffer`}
        </Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {chips.map((c) => {
            const on = c.key === category;
            return (
              <PressableScale
                key={String(c.key)}
                onPress={() => setCategory(c.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={[styles.chip, { backgroundColor: on ? colors.inverse : colors.segment }]}
              >
                <Text style={[styles.chipText, { color: on ? colors.inverseText : colors.textPrimary }]}>
                  {c.label}
                </Text>
              </PressableScale>
            );
          })}
        </ScrollView>
      )}

      <FlatList
        horizontal
        data={columns(results)}
        keyExtractor={(col) => col[0]?.emoji ?? ''}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={styles.grid}
        renderItem={({ item: col }) => (
          <View>
            {col.map((e) => (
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
        <Text style={[styles.count, { color: colors.textSecondary }]}>Höchstens 5 Texte und Sticker pro Sticker.</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.md },
  search: {
    height: SEARCH_HEIGHT,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.md,
  },
  input: { flex: 1, padding: 0, fontFamily: Fonts.medium, fontSize: FontSize.md },
  chips: { gap: Space.xs },
  chip: {
    height: CHIP_HEIGHT,
    paddingHorizontal: Space.md,
    borderRadius: Radii.pill,
    justifyContent: 'center',
  },
  chipText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  count: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  grid: { height: CELL * ROWS },
  cell: { width: CELL, height: CELL, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: FontSize.xl },
});
