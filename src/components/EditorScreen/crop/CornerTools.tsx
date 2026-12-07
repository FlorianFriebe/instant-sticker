import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import { ScrubRuler } from '../../ui';
import { CORNER_RULER } from '../editorOptions';
import { formatNumber } from './editorFormat';
import { CORNER_SQUARE, CORNER_TIKTOK, cornerChoice, type CornerChoice } from './cornerPresets';

interface CornerToolsProps {
  /** Rounding in percent of the shorter crop side. */
  percent: number;
  onChange: (percent: number) => void;
  /** The saved "Eigene" value (%). */
  own: number;
  /** The ruler moved: "Eigene" follows it. */
  onFollowOwn: (percent: number) => void;
  /** The ruler settled: store "Eigene". */
  onSaveOwn: (percent: number) => void;
}

const TILE = 44;
const GLYPH = 18;
/** Largest corner radius of the small shape glyph (a 30 % rounding draws as a circle-ish square). */
const GLYPH_MAX_RADIUS = GLYPH / 2;

const pct = (v: number) => `${formatNumber(v)} %`;

/**
 * "Rundung": three quick buttons (Eckig, TikTok, Eigene) above the ruler. Moving the
 * ruler away from Eckig/TikTok lands on "Eigene", which remembers the value.
 */
export const CornerTools: React.FC<CornerToolsProps> = ({ percent, onChange, own, onFollowOwn, onSaveOwn }) => {
  const { colors } = useTheme();
  const choice = cornerChoice(percent, own);

  const button = (key: CornerChoice, label: string, value: number, detail?: string) => {
    const on = choice === key;
    const fg = on ? colors.inverseText : colors.textPrimary;
    const radius = Math.min(GLYPH_MAX_RADIUS, (GLYPH * value) / CORNER_RULER.max);
    return (
      <PressableScale
        key={key}
        onPress={() => onChange(value)}
        accessibilityRole="button"
        accessibilityLabel={`Rundung ${label}${detail ? ` ${detail}` : ''}`}
        accessibilityState={{ selected: on }}
        style={[styles.tile, { backgroundColor: on ? colors.inverse : colors.segment }]}
      >
        <View style={[styles.glyph, { borderColor: fg, borderRadius: radius }]} />
        <Text numberOfLines={1} style={[styles.label, { color: fg }]}>
          {label}
          {detail ? <Text style={styles.detail}> {detail}</Text> : null}
        </Text>
      </PressableScale>
    );
  };

  return (
    <View style={styles.stack}>
      <View style={styles.row}>
        {button('square', 'Eckig', CORNER_SQUARE)}
        {button('tiktok', 'TikTok', CORNER_TIKTOK)}
        {button('own', 'Eigene', own, pct(own))}
      </View>
      <ScrubRuler
        value={percent}
        min={CORNER_RULER.min}
        max={CORNER_RULER.max}
        step={CORNER_RULER.step}
        stops={CORNER_RULER.stops}
        resetValue={CORNER_RULER.reset}
        onChange={(v) => {
          onChange(v);
          onFollowOwn(v);
        }}
        onChangeEnd={onSaveOwn}
        format={pct}
        caption="Rundung"
        accessibilityLabel="Rundung der Ecken"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.md },
  row: { flexDirection: 'row', gap: Space.xs },
  tile: {
    flex: 1,
    height: TILE,
    borderRadius: Radii.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  glyph: { width: GLYPH, height: GLYPH, borderWidth: 2 },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  detail: { fontFamily: Fonts.medium },
});
