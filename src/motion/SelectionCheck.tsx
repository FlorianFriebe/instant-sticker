/** Animated selection checkmark that spins/pops cleanly between an open ring and filled check. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CheckCircle } from '../icons';
import { useTheme } from '../ThemeContext';
import { Radii } from '../theme';
import { IconSwap } from './IconSwap';

interface SelectionCheckProps {
  selected: boolean;
  size?: number;
}

export const SelectionCheck: React.FC<SelectionCheckProps> = ({ selected, size = 28 }) => {
  const { colors } = useTheme();
  const ringSize = Math.max(18, size - 4);
  return (
    <IconSwap iconKey={selected ? 'on' : 'off'} effect="spin">
      {selected ? (
        <CheckCircle size={size} color={colors.accent} weight="fill" />
      ) : (
        <View style={[styles.ring, { width: ringSize, height: ringSize, borderColor: colors.textSecondary }]} />
      )}
    </IconSwap>
  );
};

const styles = StyleSheet.create({
  ring: { borderRadius: Radii.pill, borderWidth: 2 },
});
