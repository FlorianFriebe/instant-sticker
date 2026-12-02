import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PaintBrush, Sparkle } from 'phosphor-react-native';
import { haptic, PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { CutoutMethod } from './useCutout';

interface CutoutModeTilesProps {
  method: CutoutMethod | null;
  /** Method being prepared (ML or empty cut-out loading). */
  pending: CutoutMethod | null;
  onSelect: (method: CutoutMethod) => void;
}

const TILE = 64;
const ICON = 15;

const MODES: { key: CutoutMethod; title: string; sub: string; sparkle: boolean; brush: boolean }[] = [
  { key: 'auto', title: 'Auto', sub: 'alles erkennen', sparkle: true, brush: false },
  { key: 'adjust', title: 'Auto + Pinsel', sub: 'dann anpassen', sparkle: true, brush: true },
  { key: 'manual', title: 'Selbst', sub: 'von Hand malen', sparkle: false, brush: true },
];

/**
 * How the subject is cut out: fully automatic, automatic then corrected with the
 * brush, or painted by hand. Tapping the active tile again turns it off.
 */
export function CutoutModeTiles({ method, pending, onSelect }: CutoutModeTilesProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      {MODES.map((m) => {
        const on = m.key === method;
        const busy = m.key === pending && !on;
        const iconColor = on ? colors.inverseText : colors.accent;
        return (
          <PressableScale
            key={m.key}
            onPress={() => {
              haptic('select');
              onSelect(m.key);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${m.title}, ${m.sub}`}
            accessibilityHint={on ? 'Nochmal tippen schaltet Freistellen aus' : undefined}
            accessibilityState={{ selected: on, busy }}
            style={[
              styles.tile,
              { backgroundColor: on ? colors.inverse : colors.segment, opacity: busy ? 0.6 : 1 },
            ]}
          >
            <View style={styles.icons}>
              {m.sparkle ? <Sparkle size={ICON} color={iconColor} weight="fill" /> : null}
              {m.brush ? <PaintBrush size={ICON} color={iconColor} weight="bold" /> : null}
            </View>
            <Text style={[styles.title, { color: on ? colors.inverseText : colors.textPrimary }]}>{m.title}</Text>
            <Text style={[styles.sub, { color: on ? colors.inverseText : colors.textSecondary }]}>{m.sub}</Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Space.xs },
  tile: {
    flex: 1,
    height: TILE,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icons: { flexDirection: 'row', gap: 1, marginBottom: Space.xs },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.body },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.tiny },
});
