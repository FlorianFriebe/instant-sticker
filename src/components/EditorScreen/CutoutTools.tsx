import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Sparkle } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { SegmentedTabs, Slider } from '../ui';
import { ToolSection } from './ToolSection';
import { BRUSH_MAX, BRUSH_MIN, type CutoutState } from './useCutout';

interface CutoutToolsProps {
  cutout: CutoutState;
}

type CutoutMode = 'off' | 'auto' | 'keep' | 'erase';

const MODE_OPTIONS: { value: CutoutMode; label: string }[] = [
  { value: 'off', label: 'Aus' },
  { value: 'auto', label: 'Auto' },
  { value: 'keep', label: 'Behalten' },
  { value: 'erase', label: 'Entfernen' },
];

/**
 * "Freistellen" tab: background removal on/off, brush to keep or erase areas,
 * sticker outline and "Vorher" peek.
 */
export const CutoutTools: React.FC<CutoutToolsProps> = ({ cutout }) => {
  const { colors } = useTheme();
  const loading = cutout.status === 'loading';
  const mode: CutoutMode = cutout.active || loading ? cutout.tool : 'off';

  const selectMode = (m: CutoutMode) => {
    if (m === 'off') {
      cutout.setActive(false);
      return;
    }
    if (!cutout.active) cutout.setActive(true);
    cutout.setTool(m);
  };

  const status = loading ? (
    <View style={styles.statusRow}>
      <ActivityIndicator size="small" color={colors.accent} />
      <Text style={[styles.hint, { color: colors.textSecondary }]}>Motiv wird erkannt …</Text>
    </View>
  ) : cutout.status === 'error' && cutout.error ? (
    <Text style={[styles.hint, { color: colors.danger }]}>{cutout.error}</Text>
  ) : cutout.brushing ? (
    <Text style={[styles.hint, { color: colors.textSecondary }]}>
      Mit dem Finger übers Bild malen. Der Pinsel korrigiert die Auswahl.
    </Text>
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
          value={mode}
          onChange={selectMode}
        />
        {status}
      </ToolSection>

      {cutout.brushing ? (
        <ToolSection label="Pinselgröße" value={`${Math.round(cutout.brushSize)} px`}>
          <Slider
            value={cutout.brushSize}
            min={BRUSH_MIN}
            max={BRUSH_MAX}
            step={1}
            onChange={cutout.setBrushSize}
            accessibilityLabel="Pinselgröße"
          />
        </ToolSection>
      ) : null}

      {cutout.active && cutout.strokes.length > 0 ? (
        <View style={styles.linkRow}>
          <Pressable onPress={cutout.undoStroke} accessibilityRole="button" hitSlop={8}>
            <Text style={[styles.link, { color: colors.accent }]}>Rückgängig</Text>
          </Pressable>
          <Pressable onPress={cutout.resetStrokes} accessibilityRole="button" hitSlop={8}>
            <Text style={[styles.link, { color: colors.textSecondary }]}>
              Korrekturen verwerfen
            </Text>
          </Pressable>
        </View>
      ) : null}

      {cutout.active ? (
        <>
          <ToolSection label="Sticker-Umriss">
            <View style={styles.switchRow}>
              <Text style={[styles.hint, styles.grow, { color: colors.textSecondary }]}>
                Rand ums Motiv. Farbe und Dicke unter „Zuschnitt“.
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
  linkRow: { flexDirection: 'row', justifyContent: 'space-between' },
  link: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  peek: {
    height: 40,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  peekLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.body },
});
