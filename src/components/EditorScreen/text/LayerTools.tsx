/**
 * "Text" tab: one row with Text / Stift / Sticker as icons and the strip of everything on the sticker,
 * then the sub-tab's tools (one fixed height for all three, as tall as the other editor tabs).
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { PencilSimple, Smiley, TextT } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Control } from '../../../theme';
import { SegmentedTabs } from '../../ui';

/** Sub-tabs of "Text": texts, drawing with the pen, emoji stickers. */
export type LayerTab = 'text' | 'pen' | 'sticker';

interface LayerToolsProps {
  tab: LayerTab;
  onSelectTab: (tab: LayerTab) => void;
  /** `ElementStrip`: shown in all three sub-tabs. */
  strip: React.ReactNode;
  text: React.ReactNode;
  pen: React.ReactNode;
  sticker: React.ReactNode;
}

const ICON = 18;

export const LayerTools: React.FC<LayerToolsProps> = ({ tab, onSelectTab, strip, text, pen, sticker }) => {
  const { colors } = useTheme();
  const tone = (on: boolean) => (on ? colors.accent : colors.textSecondary);
  return (
    <View style={styles.stack}>
      <View style={styles.top}>
        <View style={styles.switch}>
          <SegmentedTabs<LayerTab>
            height={36}
            options={[
              {
                value: 'text',
                label: '',
                a11y: 'Text',
                icon: (on) => <TextT size={ICON} color={tone(on)} weight="bold" />,
              },
              {
                value: 'pen',
                label: '',
                a11y: 'Stift',
                icon: (on) => <PencilSimple size={ICON} color={tone(on)} weight="bold" />,
              },
              {
                value: 'sticker',
                label: '',
                a11y: 'Sticker',
                icon: (on) => <Smiley size={ICON} color={tone(on)} weight="bold" />,
              },
            ]}
            value={tab}
            onChange={onSelectTab}
          />
        </View>
        <View style={styles.strip}>{strip}</View>
      </View>
      {/* All three bodies stay laid out side by side on top of each other, so the
          sheet is as tall as the tallest one and does not jump when switching. */}
      <View style={styles.bodies}>
        {(['text', 'pen', 'sticker'] as const).map((key, i) => {
          const on = key === tab;
          return (
            <View
              key={key}
              style={[styles.body, i > 0 ? styles.overlap : null, on ? null : styles.hidden]}
              pointerEvents={on ? 'auto' : 'none'}
              importantForAccessibility={on ? 'auto' : 'no-hide-descendants'}
              accessibilityElementsHidden={!on}
            >
              {key === 'text' ? text : key === 'pen' ? pen : sticker}
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
  top: { flexDirection: 'row', alignItems: 'center', gap: Control.gap },
  switch: { width: Control.layerSwitchWidth },
  strip: { flex: 1, minWidth: 0 },
  bodies: { flexDirection: 'row', alignItems: 'flex-start' },
  body: { width: '100%' },
  overlap: { marginLeft: '-100%' },
  hidden: { opacity: 0 },
});
