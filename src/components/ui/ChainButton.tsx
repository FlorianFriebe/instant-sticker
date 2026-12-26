import { Brand } from '../../theme';
import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { LinkSimple, LinkSimpleBreak } from '../../icons';
import { haptic } from '../../motion';
import { useTheme } from '../../ThemeContext';

interface ChainButtonProps {
  /** Closed chain: width and height only change together. */
  locked: boolean;
  onToggle: () => void;
  size: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Chain for the width/height ratio of a text or sticker layer: closed = orange
 * with a white chain, open = white with a broken orange chain.
 */
export const ChainButton: React.FC<ChainButtonProps> = ({ locked, onToggle, size, style, accessibilityLabel = 'Seitenverhältnis sperren' }) => {
  const { colors } = useTheme();
  const Glyph = locked ? LinkSimple : LinkSimpleBreak;
  return (
    <Pressable
      onPress={() => {
        haptic('tick');
        onToggle();
      }}
      hitSlop={10}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: locked }}
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: locked ? colors.accent : Brand.white,
          borderColor: locked ? Brand.white : colors.accent,
        },
        style,
      ]}
    >
      <Glyph size={Math.round(size * 0.55)} color={locked ? Brand.white : colors.accent} weight="bold" />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: { borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
