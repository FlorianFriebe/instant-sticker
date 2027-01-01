import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { ImageSquare, Lock } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Colors, Fonts, FontSize, Radii, Space } from '../../theme';
import { Button, Card, contentColumn } from '../ui';

interface NoAccessCardProps {
  onAllow: () => void;
  /** Pick single photos with the system picker instead of full access. */
  onPickSelection: () => void;
}

const PLACEHOLDERS = 6;

/** "Kein Zugriff auf Fotos": card with both ways forward and a greyed-out grid. */
export const NoAccessCard: React.FC<NoAccessCardProps> = ({ onAllow, onPickSelection }) => {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <Card style={styles.card}>
        <View style={styles.head}>
          <View style={styles.icon}>
            <Lock size={22} color={colors.danger} weight="bold" />
          </View>
          <View style={styles.grow}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>Kein Zugriff auf Fotos</Text>
            <Text style={[styles.text, { color: colors.textSecondary }]}>
              Ohne Zugriff sieht Sticker-Magnet keine neuen Screenshots.
            </Text>
          </View>
        </View>
        <Button label="Zugriff erlauben" height={40} onPress={onAllow} />
        <Button label="Einzelne Bilder wählen" variant="text" height={40} onPress={onPickSelection} />
      </Card>
      <View style={styles.grid}>
        {Array.from({ length: PLACEHOLDERS }, (_, i) => (
          <View key={i} style={[styles.slot, { borderColor: colors.handle }]}>
            <ImageSquare size={22} color={colors.textSecondary} weight="bold" />
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: Space.lg + 2 },
  card: { ...contentColumn, gap: Space.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  icon: {
    width: 48,
    height: 48,
    borderRadius: Radii.pill,
    backgroundColor: Colors.dangerSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: { flex: 1, gap: Space.xxs },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.lg + 2 },
  text: { fontFamily: Fonts.regular, fontSize: FontSize.body, lineHeight: FontSize.body * 1.4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm, opacity: 0.5 },
  slot: {
    width: '31.5%',
    aspectRatio: 1,
    borderRadius: Radii.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
