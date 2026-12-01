import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Radii, Space } from '../../theme';
import type { BorderStyle } from '../../types';
import { SegmentedTabs } from '../ui';
import { ColorRow } from './ColorRow';
import { CORNER_OPTIONS, SWATCH_COLORS } from './editorOptions';
import { ToolSection } from './ToolSection';

interface StyleToolsProps {
  cornerRadiusRatio: number;
  onSelectCorner: (ratio: number) => void;
  borderStyle: BorderStyle;
  onSelectBorder: (style: BorderStyle) => void;
  borderColor: string;
  onSelectBorderColor: (hex: string) => void;
  thickBorder: boolean;
  onToggleThickBorder: () => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

const WHITE = '#FFFFFF';
const BLACK = '#111111';

/** Colour shown for the current border; null = no border. */
function borderValue(style: BorderStyle, color: string): string | null {
  if (style === 'none') return null;
  if (style === 'white') return WHITE;
  if (style === 'black') return BLACK;
  return color;
}

function borderLabel(value: string | null): string {
  if (value === null) return 'Aus';
  return SWATCH_COLORS.find((c) => c.hex === value)?.label ?? 'Eigene Farbe';
}

/** "Ecken" presets as tiles and "Rand" as colour swatches, custom colour and thickness. */
export const StyleTools: React.FC<StyleToolsProps> = ({
  cornerRadiusRatio,
  onSelectCorner,
  borderStyle,
  onSelectBorder,
  borderColor,
  onSelectBorderColor,
  thickBorder,
  onToggleThickBorder,
  recentColors,
  onRememberColor,
}) => {
  const { colors } = useTheme();
  const activeCorner = CORNER_OPTIONS.find((o) => Math.abs(cornerRadiusRatio - o.value) < 0.005);
  const value = borderValue(borderStyle, borderColor);

  const selectBorder = (hex: string | null) => {
    if (hex === null) onSelectBorder('none');
    else if (hex === WHITE) onSelectBorder('white');
    else if (hex === BLACK) onSelectBorder('black');
    else {
      onSelectBorderColor(hex);
      onSelectBorder('custom');
    }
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

      <ToolSection label="Rand" value={borderLabel(value)}>
        <ColorRow
          id="border"
          value={value}
          allowNone
          onSelect={selectBorder}
          recent={recentColors}
          onRemember={onRememberColor}
        />
        {borderStyle !== 'none' ? (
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
        ) : null}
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
});
