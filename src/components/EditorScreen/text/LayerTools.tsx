/**
 * "Text" tab: the strip of everything on the sticker (with "+"), then the tools of Text, Stift or
 * Sticker (one fixed height for all three). Which one shows is chosen on the editor tab itself:
 * tapping the open tab again moves on (`layerCycle.ts`).
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Control } from '../../../theme';

/** Sub-tabs of "Text": texts, drawing with the pen, emoji stickers. */
export type LayerTab = 'text' | 'pen' | 'sticker';

interface LayerToolsProps {
  tab: LayerTab;
  /** `ElementStrip`: shown in all three sub-tabs. */
  strip: React.ReactNode;
  text: React.ReactNode;
  pen: React.ReactNode;
  sticker: React.ReactNode;
}

export const LayerTools: React.FC<LayerToolsProps> = ({ tab, strip, text, pen, sticker }) => {
  return (
    <View style={styles.stack}>
      {strip}
      {/* All three bodies lie on top of each other in the fixed tab height; the emoji and
          picture grids of "Sticker" fill the rest and scroll inside it. */}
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
  stack: { flex: 1, gap: Control.rowGap },
  bodies: { flex: 1, flexDirection: 'row' },
  body: { width: '100%' },
  overlap: { marginLeft: '-100%' },
  hidden: { opacity: 0 },
});
