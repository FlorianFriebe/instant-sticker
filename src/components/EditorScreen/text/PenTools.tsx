import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { ArrowCounterClockwise, CaretLeft, Trash } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import { ScrubRuler } from '../../ui';
import { ColorPanel } from '../color/ColorPanel';
import { PALETTE, PEN_RULER } from '../editorOptions';

interface PenToolsProps {
  penColor: string;
  onSelectPenColor: (hex: string) => void;
  penSize: number;
  onChangePenSize: (size: number) => void;
  strokeCount: number;
  onRemoveLast: () => void;
  onClear: () => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

const ICON = 15;
const COLOR_DOT = 24;

/** "Text → Stift": draw lines on the sticker. */
export const PenTools: React.FC<PenToolsProps> = ({
  penColor,
  onSelectPenColor,
  penSize,
  onChangePenSize,
  strokeCount,
  onRemoveLast,
  onClear,
  recentColors,
  onRememberColor,
}) => {
  const { colors } = useTheme();
  const [colorOpen, setColorOpen] = useState(false);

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
  if (colorOpen) {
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
});
