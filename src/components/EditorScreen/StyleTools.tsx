import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Colors, Fonts, FontSize, Radii, Space } from '../../theme';
import type { BorderStyle } from '../../types';
import { SegmentedTabs } from '../ui';
import { BORDER_OPTIONS, CORNER_OPTIONS } from './editorOptions';
import { ToolSection } from './ToolSection';

interface StyleToolsProps {
  cornerRadiusRatio: number;
  onSelectCorner: (ratio: number) => void;
  borderStyle: BorderStyle;
  onSelectBorder: (style: BorderStyle) => void;
  thickBorder: boolean;
  onToggleThickBorder: () => void;
}

const SWATCH = 40;

/** "Ecken" presets as tiles and "Rand" as colour swatches plus thickness. */
export const StyleTools: React.FC<StyleToolsProps> = ({
  cornerRadiusRatio,
  onSelectCorner,
  borderStyle,
  onSelectBorder,
  thickBorder,
  onToggleThickBorder,
}) => {
  const { colors } = useTheme();
  const activeCorner = CORNER_OPTIONS.find((o) => Math.abs(cornerRadiusRatio - o.value) < 0.005);
  const activeBorder = BORDER_OPTIONS.find((o) => o.value === borderStyle);
  const swatchFill: Record<BorderStyle, string> = {
    none: colors.segment,
    white: Colors.stickerBorderWhite,
    black: Colors.stickerBorderBlack,
  };

  return (
    <View style={styles.stack}>
      <ToolSection label="Ecken" value={activeCorner?.label ?? ''}>
        <View style={styles.row}>
          {CORNER_OPTIONS.map((opt) => {
            const active = opt === activeCorner;
            return (
              <Pressable
                key={opt.id}
                onPress={() => onSelectCorner(opt.value)}
                accessibilityRole="button"
                accessibilityLabel={`Ecken ${opt.label}`}
                accessibilityState={{ selected: active }}
                style={[
                  styles.tile,
                  { backgroundColor: active ? colors.accent : colors.segment },
                ]}
              >
                <View
                  style={[
                    styles.glyph,
                    {
                      borderRadius: opt.iconRadius,
                      borderColor: active ? colors.accentOn : colors.textPrimary,
                    },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      </ToolSection>

      <ToolSection label="Rand" value={activeBorder?.label ?? ''}>
        <View style={styles.borderRow}>
          {BORDER_OPTIONS.map((opt) => {
            const active = opt.value === borderStyle;
            return (
              <Pressable
                key={opt.value}
                onPress={() => onSelectBorder(opt.value)}
                accessibilityRole="button"
                accessibilityLabel={`Rand ${opt.label}`}
                accessibilityState={{ selected: active }}
                style={[styles.ring, { borderColor: active ? colors.accent : 'transparent' }]}
              >
                <View
                  style={[styles.swatch, { backgroundColor: swatchFill[opt.value], borderColor: colors.line }]}
                >
                  {opt.value === 'none' ? (
                    <View style={[styles.slash, { backgroundColor: colors.textSecondary }]} />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
          {borderStyle !== 'none' ? (
            <View style={styles.thickness}>
              <SegmentedTabs
                height={36}
                options={[
                  { value: 'thin', label: 'Dünn' },
                  { value: 'thick', label: 'Dick' },
                ]}
                value={thickBorder ? 'thick' : 'thin'}
                onChange={(v) => {
                  if ((v === 'thick') !== thickBorder) onToggleThickBorder();
                }}
              />
            </View>
          ) : (
            <Text style={[styles.hint, { color: colors.textSecondary }]}>Kein Rand</Text>
          )}
        </View>
      </ToolSection>
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.lg },
  row: { flexDirection: 'row', gap: Space.sm },
  tile: {
    flex: 1,
    height: 52,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: { width: 22, height: 22, borderWidth: 2 },
  borderRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  ring: {
    width: SWATCH + 8,
    height: SWATCH + 8,
    borderRadius: (SWATCH + 8) / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: SWATCH,
    height: SWATCH,
    borderRadius: SWATCH / 2,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  slash: { width: SWATCH, height: 2, transform: [{ rotate: '-45deg' }] },
  thickness: { flex: 1, marginLeft: Space.xs },
  hint: { marginLeft: Space.xs, fontFamily: Fonts.medium, fontSize: FontSize.sm },
});
