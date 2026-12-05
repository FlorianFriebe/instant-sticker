import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowCounterClockwise, CaretLeft, PencilSimple, Smiley, Trash } from 'phosphor-react-native';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { ScrubRuler, SegmentedTabs } from '../ui';
import { ColorPanel } from './ColorPanel';
import { PAINT_EMOJIS, PALETTE, PEN_RULER } from './editorOptions';

export type PaintTab = 'pen' | 'emoji';

interface PaintToolsProps {
  tab: PaintTab;
  onSelectTab: (tab: PaintTab) => void;
  penColor: string;
  onSelectPenColor: (hex: string) => void;
  penSize: number;
  onChangePenSize: (size: number) => void;
  strokeCount: number;
  onRemoveLast: () => void;
  onClear: () => void;
  canAddEmoji: boolean;
  onAddEmoji: (emoji: string) => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

const ICON = 15;
const COLOR_DOT = 24;
const EMOJI_CELL = 40;

/** "Malen": draw lines with the pen, or put emojis on the sticker as movable layers. */
export const PaintTools: React.FC<PaintToolsProps> = ({
  tab,
  onSelectTab,
  penColor,
  onSelectPenColor,
  penSize,
  onChangePenSize,
  strokeCount,
  onRemoveLast,
  onClear,
  canAddEmoji,
  onAddEmoji,
  recentColors,
  onRememberColor,
}) => {
  const { colors } = useTheme();
  const [colorOpen, setColorOpen] = useState(false);
  const icon = (Glyph: typeof Smiley) =>
    function TabIcon(on: boolean) {
      return <Glyph size={ICON} color={on ? colors.accent : colors.textSecondary} weight="bold" />;
    };

  const chip = (label: string, Comp: typeof Trash, onPress: () => void, disabled: boolean) => (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={[styles.chip, { backgroundColor: colors.segment, opacity: disabled ? 0.4 : 1 }]}
    >
      <Comp size={ICON} color={colors.textPrimary} weight="bold" />
      <Text style={[styles.chipLabel, { color: colors.textPrimary }]}>{label}</Text>
    </PressableScale>
  );

  let body: React.ReactNode;
  if (tab === 'emoji') {
    body = (
      <View style={styles.stackSm}>
        <View style={styles.emojiGrid}>
          {PAINT_EMOJIS.map((e) => (
            <PressableScale
              key={e}
              onPress={() => onAddEmoji(e)}
              disabled={!canAddEmoji}
              accessibilityRole="button"
              accessibilityLabel={`Emoji ${e} einfügen`}
              style={[styles.emojiCell, { opacity: canAddEmoji ? 1 : 0.4 }]}
            >
              <Text style={styles.emoji}>{e}</Text>
            </PressableScale>
          ))}
        </View>
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          {canAddEmoji ? 'Emoji auf dem Sticker ziehen, mit zwei Fingern drehen und größer machen.' : 'Höchstens 5 Texte und Emojis pro Sticker.'}
        </Text>
      </View>
    );
  } else if (colorOpen) {
    body = (
      <ColorPanel
        id="paint-pen"
        value={penColor}
        onSelect={(hex) => {
          if (hex) onSelectPenColor(hex);
        }}
        swatches={PALETTE.slice(0, 6)}
        size={26}
        recent={recentColors}
        onRemember={onRememberColor}
        leading={
          <PressableScale
            onPress={() => setColorOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Zurück"
            style={[styles.chip, styles.back, { backgroundColor: colors.segment }]}
          >
            <CaretLeft size={14} color={colors.textPrimary} weight="bold" />
            <Text style={[styles.chipLabel, { color: colors.textPrimary }]}>{`${penSize} px`}</Text>
          </PressableScale>
        }
      />
    );
  } else {
    body = (
      <View style={styles.stackSm}>
        <ScrubRuler
          value={penSize}
          min={PEN_RULER.min}
          max={PEN_RULER.max}
          step={PEN_RULER.step}
          stops={PEN_RULER.stops}
          resetValue={PEN_RULER.reset}
          onChange={onChangePenSize}
          format={(v) => `${v} px`}
          caption="Stift"
          accessibilityLabel="Stiftdicke"
          accessory={
            <PressableScale
              onPress={() => setColorOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Farbe des Stifts"
              style={[styles.chip, { backgroundColor: colors.segment }]}
            >
              <View style={[styles.colorDot, { backgroundColor: penColor, borderColor: colors.segmentOn }]} />
              <Text style={[styles.chipLabel, { color: colors.textPrimary }]}>Farbe</Text>
            </PressableScale>
          }
        />
        <View style={styles.row}>
          {chip('Letzte Linie weg', ArrowCounterClockwise, onRemoveLast, strokeCount === 0)}
          {chip('Alle weg', Trash, onClear, strokeCount === 0)}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.stack}>
      <SegmentedTabs<PaintTab>
        height={36}
        options={[
          { value: 'pen', label: 'Stift', icon: icon(PencilSimple) },
          { value: 'emoji', label: 'Emoji', icon: icon(Smiley) },
        ]}
        value={tab}
        onChange={(t) => {
          setColorOpen(false);
          onSelectTab(t);
        }}
      />
      {body}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.lg },
  stackSm: { gap: Space.md },
  row: { flexDirection: 'row', justifyContent: 'center', gap: Space.sm },
  chip: {
    height: 32,
    paddingLeft: Space.sm,
    paddingRight: Space.md,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
  },
  back: { gap: Space.xs },
  colorDot: { width: COLOR_DOT, height: COLOR_DOT, borderRadius: Radii.pill, borderWidth: 2 },
  chipLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: Space.xs },
  emojiCell: { width: EMOJI_CELL, height: EMOJI_CELL, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: FontSize.xl },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center' },
});
