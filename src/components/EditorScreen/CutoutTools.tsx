import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Sparkle } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { SegmentedTabs } from '../ui';
import { ToolSection } from './ToolSection';
import type { CutoutState } from './useCutout';

interface CutoutToolsProps {
  cutout: CutoutState;
}

type CutoutMode = 'off' | 'auto';

const MODE_OPTIONS: { value: CutoutMode; label: string }[] = [
  { value: 'off', label: 'Aus' },
  { value: 'auto', label: 'Auto' },
];

/** "Freistellen" tab: background removal on/off, status, sticker outline and "Vorher" peek. */
export const CutoutTools: React.FC<CutoutToolsProps> = ({ cutout }) => {
  const { colors } = useTheme();
  const loading = cutout.status === 'loading';

  const status = loading ? (
    <View style={styles.statusRow}>
      <ActivityIndicator size="small" color={colors.accent} />
      <Text style={[styles.hint, { color: colors.textSecondary }]}>Motiv wird erkannt …</Text>
    </View>
  ) : cutout.status === 'error' && cutout.error ? (
    <Text style={[styles.hint, { color: colors.danger }]}>{cutout.error}</Text>
  ) : cutout.active ? (
    <View style={styles.statusRow}>
      <Sparkle size={14} color={colors.accent} weight="fill" />
      <Text style={[styles.status, { color: colors.textPrimary }]}>Motiv erkannt</Text>
    </View>
  ) : (
    <Text style={[styles.hint, { color: colors.textSecondary }]}>
      Entfernt den Hintergrund direkt auf dem Handy. Kostenlos, ohne Upload.
    </Text>
  );

  return (
    <View style={styles.stack}>
      <ToolSection label="Modus">
        <SegmentedTabs<CutoutMode>
          height={36}
          options={MODE_OPTIONS}
          value={cutout.active || loading ? 'auto' : 'off'}
          onChange={(m) => cutout.setActive(m === 'auto')}
        />
        {status}
      </ToolSection>

      {cutout.active ? (
        <>
          <ToolSection label="Sticker-Umriss">
            <View style={styles.switchRow}>
              <Text style={[styles.hint, styles.grow, { color: colors.textSecondary }]}>
                Rand ums Motiv. Farbe und Dicke unter „Stil“.
              </Text>
              <Switch
                value={cutout.outline}
                onValueChange={cutout.setOutline}
                trackColor={{ true: colors.accent, false: colors.segment }}
                thumbColor={colors.accentOn}
              />
            </View>
          </ToolSection>
          <Pressable
            onPressIn={() => cutout.setShowOriginal(true)}
            onPressOut={() => cutout.setShowOriginal(false)}
            accessibilityRole="button"
            accessibilityHint="Gedrückt halten zeigt das Original"
            style={({ pressed }) => [
              styles.peek,
              { backgroundColor: pressed ? colors.inverse : colors.segment },
            ]}
          >
            {({ pressed }) => (
              <Text
                style={[styles.peekLabel, { color: pressed ? colors.inverseText : colors.textPrimary }]}
              >
                Gedrückt halten: Vorher
              </Text>
            )}
          </Pressable>
        </>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.lg },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  status: { fontFamily: Fonts.semibold, fontSize: FontSize.body },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  grow: { flex: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  peek: {
    height: 40,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  peekLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.body },
});
