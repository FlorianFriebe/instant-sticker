import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ImageSquare } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Colors, Fonts, FontSize, Illustration, Radii, Space } from '../../theme';

/** Onboarding 2: a card asking for access to photos and videos. */
export function GalleryArt() {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <View style={styles.head}>
        <View style={styles.icon}>
          <ImageSquare size={22} color={colors.accent} />
        </View>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Zugriff auf Fotos und Videos</Text>
      </View>
      <View style={styles.grid}>
        {Illustration.tiles.map((c, i) => (
          <View key={i} style={[styles.tile, { backgroundColor: c }]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 280,
    padding: Space.lg + 2,
    borderRadius: Radii.sheet,
    gap: Space.md,
    elevation: 10,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.sm + 2 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: Radii.pill,
    backgroundColor: Colors.accentSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tile: { width: (280 - 2 * (Space.lg + 2) - 3 * 6) / 4, aspectRatio: 1, borderRadius: Radii.sm + 2 },
});
