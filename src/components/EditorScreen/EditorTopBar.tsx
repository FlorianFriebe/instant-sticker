import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CaretLeft } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { GlassButton } from '../ui';

interface EditorTopBarProps {
  onBack: () => void;
  onDone: () => void;
}

/** Back (glass) and the orange "Fertig" button that opens the preview; the tab names sit in the sheet below. */
export const EditorTopBar: React.FC<EditorTopBarProps> = ({ onBack, onDone }) => {
  const { colors } = useTheme();
  return (
    <View style={styles.bar}>
      <GlassButton
        icon={<CaretLeft size={20} color={colors.textPrimary} weight="bold" />}
        onPress={onBack}
        accessibilityLabel="Zurück"
        size={44}
        style={{ backgroundColor: colors.card }}
      />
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
});
