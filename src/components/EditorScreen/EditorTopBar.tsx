import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CaretLeft } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { GlassButton } from '../ui';

interface EditorTopBarProps {
  /** Name of the active tab, e.g. "Zuschnitt". */
  title: string;
  onBack: () => void;
  onDone: () => void;
}

/** Back (glass), tab title, and the orange "Fertig" button that opens the preview. */
export const EditorTopBar: React.FC<EditorTopBarProps> = ({ title, onBack, onDone }) => {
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
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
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
  title: { fontFamily: Fonts.semibold, fontSize: FontSize.xl },
  done: {
    height: 44,
    paddingHorizontal: Space.lg + 2,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { fontFamily: Fonts.bold, fontSize: FontSize.lg },
});
