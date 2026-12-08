/**
 * "Text → Farbe": colour of the text, and with a speech bubble or banner a switch
 * to colour the shape behind it instead.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Space } from '../../../theme';
import type { MemeTextStyle } from '../../../types';
import { SegmentedTabs } from '../../ui';
import { ColorPanel } from '../color/ColorPanel';
import { PALETTE } from '../editorOptions';

type ColorTarget = 'text' | 'shape';

interface TextColorToolsProps {
  textStyle: MemeTextStyle;
  onChangeTextStyle: (patch: Partial<MemeTextStyle>) => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

const TEXT_SWATCHES = PALETTE.slice(0, 7);

export function TextColorTools({ textStyle, onChangeTextStyle, recentColors, onRememberColor }: TextColorToolsProps) {
  const [target, setTarget] = useState<ColorTarget>('text');
  const shape = textStyle.shape ?? 'none';
  const onShape = shape !== 'none' && target === 'shape';
  return (
    <View style={styles.stack}>
      {shape !== 'none' ? (
        <SegmentedTabs<ColorTarget>
          height={36}
          options={[
            { value: 'text', label: 'Text' },
            { value: 'shape', label: shape === 'bubble' ? 'Sprechblase' : 'Banner' },
          ]}
          value={target}
          onChange={setTarget}
        />
      ) : null}
      <ColorPanel
        id={onShape ? 'text-shape-color' : 'text-color'}
        value={onShape ? (textStyle.shapeColor ?? '#FFFFFF') : textStyle.color}
        onSelect={(hex) => {
          if (!hex) return;
          onChangeTextStyle(onShape ? { shapeColor: hex } : { color: hex });
        }}
        swatches={TEXT_SWATCHES}
        size={28}
        recent={recentColors}
        onRemember={onRememberColor}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Space.md },
});
