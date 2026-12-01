import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { BottomSheet } from '../ui';

interface ExportProgressSheetProps {
  isAnimated: boolean;
  /** Name of the target pack, if known. */
  packName: string | null;
}

/** Shown while the sticker is encoded and saved. */
export const ExportProgressSheet: React.FC<ExportProgressSheetProps> = ({
  isAnimated,
  packName,
}) => {
  const { colors } = useTheme();
  return (
    <BottomSheet style={styles.sheet}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>Sticker wird erstellt</Text>
      <View style={[styles.ring, { backgroundColor: colors.segment }]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
      <View style={[styles.box, { backgroundColor: colors.segment }]}>
        <Text style={[styles.step, { color: colors.textPrimary }]}>
          {isAnimated ? 'Kodiere animiertes WebP…' : 'Speichere Sticker…'}
        </Text>
        {packName ? (
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            In „{packName}“
          </Text>
        ) : null}
      </View>
    </BottomSheet>
  );
};

const RING = 96;

const styles = StyleSheet.create({
  sheet: {
    gap: Space.lg,
  },
  title: {
    textAlign: 'center',
    fontFamily: Fonts.bold,
    fontSize: FontSize.title,
  },
  ring: {
    alignSelf: 'center',
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  box: {
    borderRadius: Radii.xl,
    padding: Space.md + 2,
    alignItems: 'center',
    gap: Space.xs,
  },
  step: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
  },
  sub: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.body,
  },
});
