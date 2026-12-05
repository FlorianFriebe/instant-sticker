import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowArcLeft, ArrowArcRight, CaretLeft } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { GlassButton } from '../ui';

interface EditorTopBarProps {
  onBack: () => void;
  onDone: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

/** Back (glass) and the orange "Fertig" button that opens the preview; the tab names sit in the sheet below. */
export const EditorTopBar: React.FC<EditorTopBarProps> = ({ onBack, onDone, canUndo, canRedo, onUndo, onRedo }) => {
  const { colors } = useTheme();
  const step = (label: string, on: boolean, onPress: () => void, icon: React.ReactNode) => (
    <GlassButton
      icon={icon}
      onPress={onPress}
      disabled={!on}
      accessibilityLabel={label}
      size={44}
      style={{ backgroundColor: colors.card }}
    />
  );
  return (
    <View style={styles.bar}>
      <View style={styles.left}>
        <GlassButton
          icon={<CaretLeft size={20} color={colors.textPrimary} weight="bold" />}
          onPress={onBack}
          accessibilityLabel="Zurück"
          size={44}
          style={{ backgroundColor: colors.card }}
        />
        {step('Rückgängig', canUndo, onUndo, <ArrowArcLeft size={20} color={colors.textPrimary} weight="bold" />)}
        {step('Wiederholen', canRedo, onRedo, <ArrowArcRight size={20} color={colors.textPrimary} weight="bold" />)}
      </View>
      <Pressable
        onPress={onDone}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.done,
          { backgroundColor: pressed ? colors.accentPressed : colors.accent },
        ]}
      >
        <Text style={[styles.doneText, { color: colors.accentOn }]}>Fertig</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.lg,
    paddingVertical: Space.sm,
  },
  done: {
    height: 44,
    paddingHorizontal: Space.lg + 2,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { fontFamily: Fonts.bold, fontSize: FontSize.lg },
  left: { flexDirection: 'row', gap: Space.sm },
});
