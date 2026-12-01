import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';

interface ToolSectionProps {
  label: string;
  /** Current value shown on the right, e.g. "Rund" or "0:02 – 0:05". */
  value?: React.ReactNode;
  children: React.ReactNode;
}

/** Labelled block inside an editor tab: "Format", "Ecken", "Tempo", … */
export function ToolSection({ label, value, children }: ToolSectionProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
        {typeof value === 'string' ? (
          <Text style={[styles.value, { color: colors.textSecondary }]}>{value}</Text>
        ) : (
          value
        )}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Space.sm },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.body },
  value: { fontFamily: Fonts.medium, fontSize: FontSize.sm },
});
