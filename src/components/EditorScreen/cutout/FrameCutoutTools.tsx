/**
 * "Freistellen" for videos and GIFs, built like the photo tab: "Auswahl" switches automatic
 * subject detection on (with "Vorher" to peek), "Rand" sets outline, its colour and the colour
 * behind the subject (first square = transparent). The canvas shows one cut-out frame right away;
 * every frame is cut out on its own when the preview or the sticker is made. Pen tools stay photo-only.
 */
import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { Selection, Sparkle } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Space } from '../../../theme';
import { EditorButton, ScrubRuler, SegmentedTabs, ToolCard, ToolCardGrid, ToolRow, ToolRows } from '../../ui';
import { useToolCards } from '../../ui/controlSize';
import { ColorPanel } from '../color/ColorPanel';
import { CUTOUT_OUTLINE_RULER } from '../editorOptions';
import { RingIcon } from '../ToolIcons';
import { PeekButton } from './PeekButton';

type FrameTab = 'select' | 'edge';

interface FrameCutoutToolsProps {
  on: boolean;
  onToggle: (on: boolean) => void;
  outlinePx: number;
  onChangeOutline: (px: number) => void;
  outlineColor: string;
  onSelectOutlineColor: (hex: string) => void;
  /** Colour behind the subject in the sticker; null = transparent. */
  background: string | null;
  onSelectBackground: (hex: string | null) => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
  /** The preview frame is being cut out right now. */
  working: boolean;
  /** Why the preview frame could not be cut out, or null. */
  error: string | null;
  /** Held down: the canvas shows the frame before cutting out. */
  onPeek: (on: boolean) => void;
}

const ICON = 15;

export const FrameCutoutTools: React.FC<FrameCutoutToolsProps> = ({
  on,
  onToggle,
  outlinePx,
  onChangeOutline,
  outlineColor,
  onSelectOutlineColor,
  background,
  onSelectBackground,
  recentColors,
  onRememberColor,
  working,
  error,
  onPeek,
}) => {
  const { colors } = useTheme();
  const [tab, setTab] = useState<FrameTab>('select');
  const cards = useToolCards();
  const pxLabel = (v: number) => (v <= 0 ? 'Aus' : `${v} px`);

  let status: React.ReactNode = null;
  if (error) {
    status = <Text style={[styles.hint, { color: colors.danger }]}>{error}</Text>;
  } else if (on && working) {
    status = (
      <View style={styles.statusRow}>
        <ActivityIndicator size="small" color={colors.accent} />
        <Text style={[styles.hint, { color: colors.textSecondary }]}>Motiv wird erkannt …</Text>
      </View>
    );
  } else if (!on && (tab === 'edge' || cards)) {
    status = <Text style={[styles.hint, { color: colors.textSecondary }]}>Erst unter „Auswahl“ das Motiv wählen.</Text>;
  }

  const selection = (
        <ToolRows>
          <ToolRow label="Auto">
            <EditorButton
              role="switch"
              selected={on}
              label="Motiv erkennen"
              icon={(c) => <Sparkle size={ICON} color={c} weight="fill" />}
              onPress={() => onToggle(!on)}
            />
            {on ? <PeekButton onPeek={onPeek} /> : null}
          </ToolRow>
        </ToolRows>
  );
  const edge = on ? (
        <ToolRows>
          <ToolRow label="Kontur">
            <ScrubRuler
              compact
              value={outlinePx}
              min={CUTOUT_OUTLINE_RULER.min}
              max={CUTOUT_OUTLINE_RULER.max}
              step={CUTOUT_OUTLINE_RULER.step}
              stops={CUTOUT_OUTLINE_RULER.stops}
              resetValue={CUTOUT_OUTLINE_RULER.reset}
              onChange={onChangeOutline}
              format={pxLabel}
              accessibilityLabel="Dicke der Kontur ums Motiv"
            />
          </ToolRow>
          <ToolRow label="Farbe">
            <ColorPanel
              id="frame-cutout-outline"
              value={outlineColor}
              onSelect={(hex) => {
                if (!hex) return;
                onSelectOutlineColor(hex);
                if (outlinePx <= 0) onChangeOutline(CUTOUT_OUTLINE_RULER.reset);
              }}
              slots={7}
              size={Control.swatch}
              recent={recentColors}
              onRemember={onRememberColor}
            />
          </ToolRow>
          <ToolRow label="Grund">
            <ColorPanel
              id="frame-cutout-background"
              value={background}
              onSelect={onSelectBackground}
              allowNone
              none="transparent"
              slots={6}
              size={Control.swatch}
              recent={recentColors}
              onRemember={onRememberColor}
            />
          </ToolRow>
        </ToolRows>
  ) : null;

  // Tablet: Auswahl and Rand as two cards side by side.
  if (cards) {
    return (
      <ToolCardGrid>
        <ToolCard title="Auswahl" icon={(c) => <Selection size={ICON} color={c} weight="bold" />}>
          {selection}
          {error || (on && working) ? status : null}
        </ToolCard>
        <ToolCard title="Rand" icon={(c) => <RingIcon size={ICON} color={c} />}>
          {edge ?? (error ? null : status)}
        </ToolCard>
      </ToolCardGrid>
    );
  }

  return (
    <View style={styles.stack}>
      <SegmentedTabs<FrameTab>
        height={36}
        options={[
          {
            value: 'select',
            label: 'Auswahl',
            icon: (sel: boolean) => <Selection size={ICON} color={sel ? colors.accent : colors.textSecondary} weight="bold" />,
          },
          {
            value: 'edge',
            label: 'Rand',
            icon: (sel: boolean) => <RingIcon size={ICON} color={sel ? colors.accent : colors.textSecondary} />,
          },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'select' ? selection : edge}
      {status}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap + Control.gap },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Space.sm },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center' },
});
