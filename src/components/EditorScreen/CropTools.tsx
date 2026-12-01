import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Crosshair, Lock } from 'phosphor-react-native';
import { Colors } from '../../theme';
import type { AspectLock, NormalizedCrop } from '../../types';
import { FORMAT_OPTIONS } from './editorOptions';
import { toolStyles } from './toolStyles';

interface CropToolsProps {
  aspectLock: AspectLock;
  onSelectAspect: (next: AspectLock) => void;
  onAutoCrop: () => void;
  onApplyPreset: (preset: NormalizedCrop) => void;
}

/** Aspect lock chips + Auto / "UI ab" / "Voll" crop presets. */
export const CropTools: React.FC<CropToolsProps> = ({
  aspectLock,
  onSelectAspect,
  onAutoCrop,
  onApplyPreset,
}) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={toolStyles.hRow}
  >
    {FORMAT_OPTIONS.map((opt) => {
      const active = aspectLock === opt.value;
      return (
        <Pressable
          key={opt.value}
          onPress={() => onSelectAspect(opt.value)}
          style={[toolStyles.chip, active && toolStyles.chipActive]}
        >
          {opt.value !== 'free' && (
            <Lock
              size={12}
              color={active ? Colors.accent : Colors.textSecondary}
              weight={active ? 'bold' : 'regular'}
            />
          )}
          <Text
            style={[toolStyles.chipText, active && toolStyles.chipTextActive]}
          >
            {opt.label}
          </Text>
        </Pressable>
      );
    })}
    <View style={styles.divV} />
    <Pressable onPress={onAutoCrop} style={toolStyles.chip}>
      <Crosshair size={13} color={Colors.accent} weight="bold" />
      <Text style={toolStyles.chipText}>Auto</Text>
    </Pressable>
    <Pressable
      onPress={() => onApplyPreset({ x: 0.03, y: 0.1, width: 0.94, height: 0.77 })}
      style={toolStyles.chip}
    >
      <Text style={toolStyles.chipText}>UI ab</Text>
    </Pressable>
    <Pressable
      onPress={() => onApplyPreset({ x: 0, y: 0, width: 1, height: 1 })}
      style={toolStyles.chip}
    >
      <Text style={toolStyles.chipText}>Voll</Text>
    </Pressable>
  </ScrollView>
);

const styles = StyleSheet.create({
  divV: {
    width: 1,
    height: 18,
    backgroundColor: Colors.border,
    marginHorizontal: 2,
  },
});
