import React from 'react';
import { StyleSheet } from 'react-native';
import { Text } from '../ui/Text';
import { ArrowRight, FilmStrip, X } from '../../icons';
import { PressableScale, barIn, barOut } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { pickedLabel } from './gallerySelection';
import Animated from 'react-native-reanimated';

interface GallerySelectionBarProps {
  count: number;
  onCancel: () => void;
  onMake: () => void;
  /** "Animation": the picked photos as one animated sticker; missing = not possible for this pick. */
  onMakeAnimation?: () => void;
}

const BAR_HEIGHT = 56;
const CLOSE_SIZE = 40;
const GO_HEIGHT = 42;
const ICON = 18;

/** Floating bar while picking several photos: ✕, "5 Fotos", "Animation" (2 to 10 photos) and "Weiter". */
export const GallerySelectionBar: React.FC<GallerySelectionBarProps> = ({ count, onCancel, onMake, onMakeAnimation }) => {
  const { colors } = useTheme();
  return (
    <Animated.View entering={barIn} exiting={barOut} style={[styles.bar, { backgroundColor: colors.card }]}>
      <PressableScale
        onPress={onCancel}
        accessibilityRole="button"
        accessibilityLabel="Auswahl beenden"
        style={[styles.close, { backgroundColor: colors.segment }]}
      >
        <X size={ICON} color={colors.textPrimary} weight="bold" />
      </PressableScale>
      <Text style={[styles.count, { color: colors.textPrimary }]}>{pickedLabel(count)}</Text>
      {onMakeAnimation ? (
        <PressableScale
          onPress={onMakeAnimation}
          accessibilityRole="button"
          accessibilityLabel="Als Animation"
          accessibilityHint="Die Fotos werden nacheinander zu einem animierten Sticker"
          style={[styles.go, { backgroundColor: colors.segment }]}
        >
          <FilmStrip size={ICON - 2} color={colors.textPrimary} weight="bold" />
          <Text style={[styles.goText, { color: colors.textPrimary }]}>Animation</Text>
        </PressableScale>
      ) : null}
      <PressableScale
        onPress={onMake}
        accessibilityRole="button"
        accessibilityHint="Der erste öffnet sich im Editor, die anderen warten oben unter „neu“"
        style={[styles.go, { backgroundColor: colors.accent }]}
      >
        <Text style={[styles.goText, { color: colors.accentOn }]}>Weiter</Text>
        <ArrowRight size={ICON - 2} color={colors.accentOn} weight="bold" />
      </PressableScale>
    </Animated.View>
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
  close: {
    width: CLOSE_SIZE,
    height: CLOSE_SIZE,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: { flex: 1, paddingLeft: Space.xs, fontFamily: Fonts.semibold, fontSize: FontSize.md },
  go: {
    height: GO_HEIGHT,
    paddingHorizontal: Space.lg,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
  },
  goText: { fontFamily: Fonts.bold, fontSize: FontSize.md },
});
