import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Sparkle } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Space } from '../../theme';
import type { AspectLock, NormalizedCrop } from '../../types';
import { Button, SegmentedTabs } from '../ui';
import { FORMAT_OPTIONS } from './editorOptions';
import { ToolSection } from './ToolSection';

interface CropToolsProps {
  aspectLock: AspectLock;
  onSelectAspect: (next: AspectLock) => void;
  onAutoCrop: () => void;
  onApplyPreset: (preset: NormalizedCrop) => void;
}

const UI_OFF_PRESET: NormalizedCrop = { x: 0.03, y: 0.1, width: 0.94, height: 0.77 };
const FULL_PRESET: NormalizedCrop = { x: 0, y: 0, width: 1, height: 1 };

/** "Format" (Frei/1:1/4:5/16:9) and "Schnell" (Auto / UI ab / Voll). */
export const CropTools: React.FC<CropToolsProps> = ({
  aspectLock,
  onSelectAspect,
  onAutoCrop,
  onApplyPreset,
}) => {
  const { colors } = useTheme();
  return (
    <View style={styles.stack}>
      <ToolSection label="Format">
        <SegmentedTabs
          options={FORMAT_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          value={aspectLock}
          onChange={onSelectAspect}
        />
      </ToolSection>
      <ToolSection label="Schnell">
        <View style={styles.row}>
          <Button
            label="Auto"
            icon={<Sparkle size={14} color={colors.accentOn} weight="fill" />}
            onPress={onAutoCrop}
            height={40}
            style={styles.flex}
          />
          <Button
            label="UI ab"
            variant="secondary"
            onPress={() => onApplyPreset(UI_OFF_PRESET)}
            height={40}
            style={styles.flex}
          />
          <Button
            label="Voll"
            variant="secondary"
            onPress={() => onApplyPreset(FULL_PRESET)}
            height={40}
            style={styles.flex}
          />
        </View>
      </ToolSection>
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.lg },
  row: { flexDirection: 'row', gap: Space.sm },
  flex: { flex: 1 },
});
