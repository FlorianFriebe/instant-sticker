/** Face of the two big areas "Datei wählen" and "Aufnehmen": round icon, name and a short hint. */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, SoundLayout, Space } from '../../../theme';
import { Text } from '../../ui/Text';

interface TileFaceProps {
  title: string;
  hint: string;
  icon: ReactNode;
  /** Colour of the round face. */
  color: string;
}

export function TileFace({ title, hint, icon, color }: TileFaceProps) {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" style={[styles.tile, { backgroundColor: colors.control }]}>
      <View style={[styles.round, { backgroundColor: color }]}>{icon}</View>
      <View>
        <Text numberOfLines={1} style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        <Text numberOfLines={1} style={[styles.hint, { color: colors.textSecondary }]}>{hint}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, borderRadius: Radii.control, alignItems: 'center', justifyContent: 'center', gap: Space.xs },
  round: {
    width: SoundLayout.tileIcon, height: SoundLayout.tileIcon, borderRadius: Radii.pill,
    alignItems: 'center', justifyContent: 'center',
  },
  title: { textAlign: 'center', fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  hint: { textAlign: 'center', fontFamily: Fonts.medium, fontSize: FontSize.xs },
});
