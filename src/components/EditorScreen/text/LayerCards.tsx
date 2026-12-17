/**
 * Tablet upright, "Text" tab (W1): the strip of everything on the sticker on top, below it the open
 * part (Text, Stift or Sticker) as a big card and the other two as small cards in a slim column on
 * the right (across: in a row below it). The small cards show a few live settings; a tap on their head makes them the big card.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowsOutSimple } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space, WideEditor } from '../../../theme';
import { ControlSizeProvider, OneColumn, useSidePanel } from '../../ui/controlSize';
import { Text } from '../../ui/Text';
import { LAYER_ICONS } from '../ModeBar';
import { CardPager } from '../wide/CardPager';
import { layerIndex, layerLabel } from './layerCycle';
import type { LayerTab } from './LayerTools';

/** Width of the column with the two small cards. */
const MINI_WIDTH = 152;
const ICON = 16;
const ORDER: LayerTab[] = ['text', 'pen', 'sticker'];

interface LayerCardsProps {
  tab: LayerTab;
  onGrow: (tab: LayerTab) => void;
  strip: React.ReactNode;
  /** Full settings of each part (big card). */
  bodies: Record<LayerTab, React.ReactNode>;
  /** A few live settings of each part (small card). */
  minis: Record<LayerTab, React.ReactNode>;
}

export function LayerCards({ tab, onGrow, strip, bodies, minis }: LayerCardsProps) {
  const { colors } = useTheme();
  const others = ORDER.filter((t) => t !== tab);
  // Across (side panel): the small cards as a row below the big one, everything at the bottom of
  // the column; only the emoji list of "Sticker" takes the whole height.
  const across = useSidePanel();

  const head = (t: LayerTab, color: string) => {
    const Glyph = LAYER_ICONS[t];
    return (
      <>
        <Glyph size={ICON} color={color} weight="bold" />
        <Text numberOfLines={1} style={[styles.title, { color: colors.textPrimary }]}>
          {layerLabel(t)}
        </Text>
      </>
    );
  };
  return (
    <View style={[styles.stack, across && styles.bottom]}>
      {strip}
      <CardPager count={3} page={layerIndex(tab)} onChange={(i) => onGrow(ORDER[i]!)}>
      <View style={across ? styles.column : styles.row}>
        <View style={[styles.card, !across ? styles.big : null, { backgroundColor: colors.toolCard }]}>
          <View style={styles.head}>{head(tab, colors.accent)}</View>
          {/* Rows below each other inside the card, also upright where the sheet has two columns. */}
          <View style={[styles.body, tab !== 'sticker' && styles.middle]}>
            <OneColumn>{bodies[tab]}</OneColumn>
          </View>
        </View>
        <View style={across ? styles.minisRow : styles.minis}>
          {others.map((t) => (
            <View key={t} style={[styles.card, styles.mini, { backgroundColor: colors.toolCard }]}>
              <PressableScale
                onPress={() => onGrow(t)}
                accessibilityRole="button"
                accessibilityLabel={`${layerLabel(t)} groß öffnen`}
                style={styles.head}
              >
                {head(t, colors.textSecondary)}
                <ArrowsOutSimple size={ICON} color={colors.textSecondary} weight="bold" />
              </PressableScale>
              <ControlSizeProvider wide={false}>{minis[t]}</ControlSizeProvider>
            </View>
          ))}
        </View>
      </View>
      </CardPager>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { flex: 1, gap: Control.rowGap },
  row: { height: WideEditor.cardHeight, flexDirection: 'row', gap: Space.md },
  card: { height: WideEditor.cardHeight, borderRadius: Radii.lg, padding: Space.md, gap: Space.sm },
  big: { flex: 1, minWidth: 0 },
  body: { flex: 1 },
  column: { gap: Space.md },
  bottom: { justifyContent: 'flex-end' },
  // Upright the card is taller than Text or Stift need: their rows stand in its middle.
  middle: { justifyContent: 'center' },
  minis: { width: MINI_WIDTH, gap: Space.md },
  minisRow: { height: WideEditor.cardHeight, flexDirection: 'row', gap: Space.md },
  mini: { flex: 1, height: undefined, paddingHorizontal: Space.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  title: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.md },
});
