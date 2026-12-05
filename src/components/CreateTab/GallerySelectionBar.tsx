import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';

interface GallerySelectionBarProps {
  count: number;
  onCancel: () => void;
  onMake: () => void;
}

const BAR_HEIGHT = 56;

/** Floating bar while picking several photos: count, "Abbrechen" and "Sticker machen". */
export const GallerySelectionBar: React.FC<GallerySelectionBarProps> = ({ count, onCancel, onMake }) => {
  const { colors } = useTheme();
  return (
    <View style={[styles.bar, { backgroundColor: colors.card }]}>
      <PressableScale onPress={onCancel} accessibilityRole="button" style={styles.cancel}>
        <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Abbrechen</Text>
      </PressableScale>
      <Text style={[styles.count, { color: colors.textPrimary }]}>{count} ausgewählt</Text>
      <PressableScale
        onPress={onMake}
        disabled={count === 0}
        accessibilityRole="button"
        accessibilityHint="Der erste öffnet sich im Editor, die anderen warten oben unter „neu“"
        style={[styles.go, { backgroundColor: colors.accent, opacity: count === 0 ? 0.4 : 1 }]}
      >
        <Text style={[styles.goText, { color: colors.accentOn }]}>Sticker machen</Text>
      </PressableScale>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    height: BAR_HEIGHT,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.sm,
    gap: Space.sm,
    elevation: 8,
  },
  cancel: { paddingHorizontal: Space.md, paddingVertical: Space.sm },
  cancelText: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  count: { flex: 1, textAlign: 'center', fontFamily: Fonts.semibold, fontSize: FontSize.md },
  go: { height: 40, paddingHorizontal: Space.lg, borderRadius: Radii.pill, justifyContent: 'center' },
  goText: { fontFamily: Fonts.bold, fontSize: FontSize.md },
});
