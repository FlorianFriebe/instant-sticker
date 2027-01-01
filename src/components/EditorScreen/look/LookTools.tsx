/** Preset thumbnails, strength, vignette and four colour-adjustment rulers. */
import { Image, StyleSheet, View } from 'react-native';
import { Sliders, Sun } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Control, FontSize, Radii, ToolGrid } from '../../../theme';
import type { LookSettings } from '../../../types';
import { EditorButton, ScrubRuler, SegmentedTabs, ToolCard, ToolCardGrid, ToolRow, ToolRows } from '../../ui';
import { LookLayer } from '../../ui/LookLayer';
import { useControl, useToolCards } from '../../ui/controlSize';
import { LOOK_FILTERS, LOOK_RULER, LOOK_STRENGTH_RULER, VIGNETTE_RULER } from '../editorOptions';

export type LookTab = 'filter' | 'light';

interface LookToolsProps {
  look: LookSettings;
  onChange: (patch: Partial<LookSettings>) => void;
  tab: LookTab;
  onSelectTab: (tab: LookTab) => void;
  thumbUri: string | null;
}

const ICON = 15;
const LIGHT = [
  ['brightness', 'Helligkeit'],
  ['contrast', 'Kontrast'],
  ['saturation', 'Sättigung'],
  ['warmth', 'Wärme'],
] as const;
const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0');
const percent = (v: number) => `${v} %`;

export function LookTools({ look, onChange, tab, onSelectTab, thumbUri }: LookToolsProps) {
  const { colors } = useTheme();
  const cards = useToolCards();
  const filter = (
    <ToolRows>
      <FilterTiles>
        {LOOK_FILTERS.map((f) => (
          <EditorButton
            key={f.value}
            label={f.label}
            accessibilityLabel={`Filter ${f.label}`}
            selected={look.filter === f.value}
            onPress={() => onChange({ filter: f.value })}
            labelStyle={styles.tileLabel}
            style={[styles.tile, cards && { height: '100%' }]}
            preview={
              <LookLayer style={[styles.thumb, { backgroundColor: colors.thumb }]} look={{ ...look, filter: f.value }}>
                {thumbUri ? <Image source={{ uri: thumbUri }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
              </LookLayer>
            }
          />
        ))}
      </FilterTiles>
      <View style={look.filter === 'none' ? styles.off : undefined} pointerEvents={look.filter === 'none' ? 'none' : 'auto'}
        importantForAccessibility={look.filter === 'none' ? 'no-hide-descendants' : 'auto'}>
        <ToolRow label="Stärke">
          <ScrubRuler compact {...LOOK_STRENGTH_RULER}
            value={look.strength ?? LOOK_STRENGTH_RULER.reset} resetValue={LOOK_STRENGTH_RULER.reset}
            onChange={(v) => onChange({ strength: v })} format={percent} accessibilityLabel="Stärke des Filters" />
        </ToolRow>
      </View>
      <ToolRow label="Vignette">
        <ScrubRuler compact {...VIGNETTE_RULER}
          value={look.vignette ?? 0} resetValue={VIGNETTE_RULER.reset}
          onChange={(v) => onChange({ vignette: v })} format={(v) => v === 0 ? 'Aus' : percent(v)} accessibilityLabel="Vignette" />
      </ToolRow>
    </ToolRows>
  );
  const light = (
    <ToolRows>
      {LIGHT.map(([key, label]) => (
        <ToolRow key={key} label={label}>
          <ScrubRuler compact {...LOOK_RULER}
            value={look[key] ?? 0} resetValue={LOOK_RULER.reset}
            onChange={(v) => onChange({ [key]: v })} format={signed} accessibilityLabel={label} />
        </ToolRow>
      ))}
    </ToolRows>
  );

  if (cards) {
    return (
      <ToolCardGrid>
        <ToolCard title="Filter" icon={(c) => <Sliders size={ICON} color={c} weight="bold" />}>{filter}</ToolCard>
        <ToolCard title="Licht" icon={(c) => <Sun size={ICON} color={c} weight="bold" />}>{light}</ToolCard>
      </ToolCardGrid>
    );
  }

  return (
    <View style={styles.stack}>
      <SegmentedTabs<LookTab>
        shape="control"
        height={ToolGrid.headHeight}
        options={[
          { value: 'filter', label: 'Filter', icon: (on) => <Sliders size={ICON} color={on ? colors.accent : colors.textSecondary} weight="bold" /> },
          { value: 'light', label: 'Licht', icon: (on) => <Sun size={ICON} color={on ? colors.accent : colors.textSecondary} weight="bold" /> },
        ]}
        value={tab}
        onChange={onSelectTab}
      />
      {tab === 'filter' ? filter : light}
    </View>
  );
}

function FilterTiles({ children }: { children: React.ReactNode }) {
  const c = useControl();
  const cards = useToolCards();
  return <View style={[styles.tiles, cards && { height: 2 * c.height + c.rowGap }]}>{children}</View>;
}

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
  tiles: { flexDirection: 'row', gap: Control.gap },
  tile: { height: ToolGrid.twoRows, flexDirection: 'column', borderRadius: Radii.control },
  thumb: { alignSelf: 'stretch', flex: 1, overflow: 'hidden', borderRadius: Radii.swatch },
  tileLabel: { fontSize: FontSize.micro },
  off: { opacity: 0.4 },
});
