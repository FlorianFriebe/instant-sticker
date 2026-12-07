import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CaretLeft, Sparkle } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import { ScrubRuler } from '../../ui';
import { ColorPanel } from '../color/ColorPanel';
import { CUTOUT_OUTLINE_RULER, PALETTE } from '../editorOptions';

interface FrameCutoutToolsProps {
  on: boolean;
  onToggle: (on: boolean) => void;
  outlinePx: number;
  onChangeOutline: (px: number) => void;
  outlineColor: string;
  onSelectOutlineColor: (hex: string) => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
  /** The preview frame is being cut out right now. */
  working: boolean;
  /** Why the preview frame could not be cut out, or null. */
  error: string | null;
}

const ICON = 18;
const TILE = 64;
const COLOR_DOT = 24;

/**
 * "Freistellen" for videos and GIFs: one switch tile. The editor canvas shows one cut-out
 * frame right away; every frame is cut out on its own when the preview or the sticker is made.
 */
export const FrameCutoutTools: React.FC<FrameCutoutToolsProps> = ({
  on,
  onToggle,
  outlinePx,
  onChangeOutline,
  outlineColor,
  onSelectOutlineColor,
  recentColors,
  onRememberColor,
  working,
  error,
}) => {
  const { colors } = useTheme();
  const [colorOpen, setColorOpen] = useState(false);
  const pxLabel = (v: number) => (v <= 0 ? 'Aus' : `${v} px`);

  return (
    <View style={styles.stack}>
      <PressableScale
        onPress={() => onToggle(!on)}
        accessibilityRole="switch"
        accessibilityState={{ checked: on }}
        style={[styles.tile, { backgroundColor: on ? colors.inverse : colors.segment }]}
      >
        <Sparkle size={ICON} color={on ? colors.inverseText : colors.accent} weight="fill" />
        <View style={styles.tileText}>
          <Text style={[styles.title, { color: on ? colors.inverseText : colors.textPrimary }]}>
            {on ? 'Hintergrund wird entfernt' : 'Hintergrund entfernen'}
          </Text>
          <Text style={[styles.sub, { color: on ? colors.inverseText : colors.textSecondary }]}>
            {working
              ? 'Wird gerade im Bild oben entfernt …'
              : 'Oben siehst du ein Bild davon. Beim Speichern wird jedes Bild freigestellt.'}
          </Text>
        </View>
      </PressableScale>

      {on && colorOpen ? (
        <ColorPanel
          id="frame-cutout-outline"
          value={outlineColor}
          onSelect={(hex) => {
            if (!hex) return;
            onSelectOutlineColor(hex);
            if (outlinePx <= 0) onChangeOutline(CUTOUT_OUTLINE_RULER.reset);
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
              style={[styles.chip, { backgroundColor: colors.segment }]}
            >
              <CaretLeft size={14} color={colors.textPrimary} weight="bold" />
              <Text style={[styles.chipLabel, { color: colors.textPrimary }]}>{pxLabel(outlinePx)}</Text>
            </PressableScale>
          }
        />
      ) : null}

      {on && !colorOpen ? (
        <ScrubRuler
          value={outlinePx}
          min={CUTOUT_OUTLINE_RULER.min}
          max={CUTOUT_OUTLINE_RULER.max}
          step={CUTOUT_OUTLINE_RULER.step}
          stops={CUTOUT_OUTLINE_RULER.stops}
          resetValue={CUTOUT_OUTLINE_RULER.reset}
          onChange={onChangeOutline}
          format={pxLabel}
          caption="Kontur"
          accessibilityLabel="Dicke der Kontur ums Motiv"
          accessory={
            <PressableScale
              onPress={() => setColorOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Farbe der Kontur"
              style={[styles.chip, { backgroundColor: colors.segment }]}
            >
              <View style={[styles.colorDot, { backgroundColor: outlineColor, borderColor: colors.segmentOn }]} />
              <Text style={[styles.chipLabel, { color: colors.textPrimary }]}>Farbe</Text>
            </PressableScale>
          }
        />
      ) : null}
      {on && error ? <Text style={[styles.hint, { color: colors.textSecondary }]}>{error}</Text> : null}
      {!on ? (
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          Auf dem Handy, kostenlos, ohne Upload. Das Ergebnis siehst du gleich oben im Bild.
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.lg },
  tile: {
    minHeight: TILE,
    borderRadius: Radii.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
  },
  tileText: { flex: 1, gap: Space.xxs },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.body },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.xs },
  chip: {
    height: 32,
    paddingLeft: Space.sm,
    paddingRight: Space.md,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
  },
  colorDot: { width: COLOR_DOT, height: COLOR_DOT, borderRadius: Radii.pill, borderWidth: 2 },
  chipLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center' },
});
