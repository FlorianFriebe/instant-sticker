import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Crop, Scissors, SlidersHorizontal, TextT } from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';
import type { EditorMode } from './editorOptions';

interface ModeBarProps {
  mode: EditorMode;
  onSelectMode: (mode: EditorMode) => void;
  /** Animated media also get the "Trimmen" tab. */
  isAnimated: boolean;
}

const renderModeIcon = (id: EditorMode, active: boolean) => {
  const color = active ? Colors.accent : Colors.textSecondary;
  const weight = active ? 'bold' : 'regular';
  switch (id) {
    case 'crop':
      return <Crop size={18} color={color} weight={weight} />;
    case 'style':
      return <SlidersHorizontal size={18} color={color} weight={weight} />;
    case 'text':
      return <TextT size={18} color={color} weight={weight} />;
    case 'trim':
      return <Scissors size={18} color={color} weight={weight} />;
  }
};

/** Bottom tab bar that switches the active editor tool. */
export const ModeBar: React.FC<ModeBarProps> = ({
  mode,
  onSelectMode,
  isAnimated,
}) => {
  const modes: { id: EditorMode; label: string }[] = isAnimated
    ? [
        { id: 'crop', label: 'Zuschnitt' },
        { id: 'style', label: 'Stil' },
        { id: 'text', label: 'Text' },
        { id: 'trim', label: 'Trimmen' },
      ]
    : [
        { id: 'crop', label: 'Zuschnitt' },
        { id: 'style', label: 'Stil' },
        { id: 'text', label: 'Text' },
      ];

  return (
    <View style={styles.modeBar}>
      {modes.map((m) => {
        const active = mode === m.id;
        return (
          <Pressable
            key={m.id}
            onPress={() => onSelectMode(m.id)}
            style={[styles.modeTab, active && styles.modeTabActive]}
          >
            {renderModeIcon(m.id, active)}
            <Text style={[styles.modeLabel, active && styles.modeLabelActive]}>
              {m.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  modeBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderColor: Colors.borderSubtle,
    paddingTop: Space.sm,
    paddingHorizontal: Space.md,
    gap: Space.sm,
  },
  modeTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: Radii.md,
    gap: 3,
  },
  modeTabActive: {
    backgroundColor: Colors.elevated,
  },
  modeLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  modeLabelActive: {
    color: Colors.accent,
    fontWeight: FontWeight.bold,
  },
});
