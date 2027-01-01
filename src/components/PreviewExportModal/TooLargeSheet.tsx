import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { Scissors, Warning } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Colors, Fonts, FontSize, Radii, Space } from '../../theme';
import { BottomSheet, Button } from '../ui';
import { ANIMATED_LIMIT_KB, formatSecondsDe, shortenRatio } from './tooLargeMath';

interface TooLargeSheetProps {
  sizeKb: number;
  /** Current playback length (trim range / speed). */
  durationMs: number;
  /** Keep this share of the trim range. */
  onShorten: (ratio: number) => void;
  onTrimManually: () => void;
  /** Handle and backdrop: back to the preview. */
  onClose: () => void;
}

/** "Zu groß für WhatsApp": size bar against the 500 KB limit and a one-tap fix. */
export const TooLargeSheet: React.FC<TooLargeSheetProps> = ({
  sizeKb,
  durationMs,
  onShorten,
  onTrimManually,
  onClose,
}) => {
  const { colors } = useTheme();
  const ratio = shortenRatio(sizeKb);
  const limitShare = Math.min(1, ANIMATED_LIMIT_KB / Math.max(sizeKb, ANIMATED_LIMIT_KB));

  return (
    <BottomSheet onDismiss={onClose}>
      <View style={styles.head}>
        <View style={styles.headIcon}>
          <Warning size={24} color={colors.danger} weight="bold" />
        </View>
        <View style={styles.grow}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>Zu groß für WhatsApp</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            Animierte Sticker dürfen höchstens {ANIMATED_LIMIT_KB} KB haben.
          </Text>
        </View>
      </View>

      <View style={styles.meter}>
        <View style={styles.meterLabels}>
          <Text style={[styles.meterValue, { color: colors.danger }]}>{sizeKb} KB</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            Grenze {ANIMATED_LIMIT_KB} KB
          </Text>
        </View>
        <View style={[styles.track, { backgroundColor: colors.segment }]}>
          <View style={[styles.fill, { backgroundColor: colors.danger }]} />
          <View
            style={[
              styles.mark,
              { left: `${limitShare * 100}%`, backgroundColor: colors.textPrimary },
            ]}
          />
        </View>
      </View>

      <View style={styles.fixHead}>
        <Text style={[styles.fixTitle, { color: colors.textPrimary }]}>So passt er</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>geschätzt</Text>
      </View>
      <View style={[styles.option, { backgroundColor: colors.segment, borderColor: colors.accent }]}>
        <View style={[styles.optionIcon, { backgroundColor: colors.accentSurface }]}>
          <Scissors size={20} color={colors.accent} weight="bold" />
        </View>
        <View style={styles.grow}>
          <Text style={[styles.fixTitle, { color: colors.textPrimary }]}>Kürzer</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            {formatSecondsDe(durationMs * ratio)} statt {formatSecondsDe(durationMs)}
          </Text>
        </View>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          ≈ {Math.round(sizeKb * ratio)} KB
        </Text>
      </View>

      <Button label="Anpassen" onPress={() => onShorten(ratio)} />
      <Button label="Selbst kürzen" variant="text" height={40} onPress={onTrimManually} />
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  headIcon: {
    width: 48,
    height: 48,
    borderRadius: Radii.pill,
    backgroundColor: Colors.dangerSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: { flex: 1, gap: Space.xxs },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.body },
  meter: { gap: Space.sm },
  meterLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  meterValue: { fontFamily: Fonts.semibold, fontSize: FontSize.body },
  track: { height: 10, borderRadius: Radii.pill },
  fill: { ...StyleSheet.absoluteFill, borderRadius: Radii.pill },
  mark: { position: 'absolute', top: -4, bottom: -4, width: 3, borderRadius: Radii.hair },
  fixHead: { flexDirection: 'row', justifyContent: 'space-between' },
  fixTitle: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  option: {
    padding: Space.md + 2,
    borderRadius: Radii.xl,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: Radii.md + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
