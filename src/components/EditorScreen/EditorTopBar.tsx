import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { ArrowArcLeft, ArrowArcRight, CaretLeft, Star } from '../../icons';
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
  /** Star: "Mein Stil" menu. */
  onStyle: () => void;
  /** Left-handed (tablet upright): back on the right, the star on the left. */
  mirrored?: boolean;
  /** Tablet upright: undo and "Weiter" sit at the bottom of the sheet; only back and the star stay here. */
  slim?: boolean;
}

/** Back, undo/redo, the "Mein Stil" star and the orange "Fertig" button; the tab names sit in the sheet below. */
export const EditorTopBar: React.FC<EditorTopBarProps> = ({
  onBack,
  onDone,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onStyle,
  mirrored = false,
  slim = false,
}) => {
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
    <View style={[styles.bar, mirrored && styles.mirrored]}>
      <View style={styles.left}>
        <GlassButton
          icon={<CaretLeft size={20} color={colors.textPrimary} weight="bold" />}
          onPress={onBack}
          accessibilityLabel="Zurück"
          size={44}
          style={{ backgroundColor: colors.card }}
        />
        {!slim &&
          step('Rückgängig', canUndo, onUndo, <ArrowArcLeft size={20} color={colors.textPrimary} weight="bold" />)}
        {!slim &&
          step('Wiederholen', canRedo, onRedo, <ArrowArcRight size={20} color={colors.textPrimary} weight="bold" />)}
      </View>
      <View style={styles.right}>
        <GlassButton
          icon={<Star size={20} color={colors.textPrimary} weight="bold" />}
          onPress={onStyle}
          accessibilityLabel="Mein Stil"
          size={44}
          style={{ backgroundColor: colors.card }}
        />
        {!slim && (
          <Pressable
            onPress={onDone}
            accessibilityRole="button"
            style={({ pressed }) => [styles.done, { backgroundColor: pressed ? colors.accentPressed : colors.accent }]}
          >
            <Text style={[styles.doneText, { color: colors.accentOn }]}>Fertig</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  mirrored: { flexDirection: 'row-reverse' },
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
  right: { flexDirection: 'row', gap: Space.sm },
});
