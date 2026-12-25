/** Lower part of the card while the sticker is made: percent and "Abbrechen", only when it takes longer. */
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { Text } from '../ui/Text';
import { ACTION_HEIGHT, MAIN_ROW } from './SavedPanel';
import { useExportProgress } from './useExportProgress';

interface CreatingPanelProps {
  isAnimated: boolean;
  /** False during the first moment, so nothing flashes when the sticker is quick. */
  showDetails: boolean;
  onCancel: () => void;
}

export function CreatingPanel({ isAnimated, showDetails, onCancel }: CreatingPanelProps) {
  const { colors } = useTheme();
  const progress = useExportProgress();
  if (!showDetails) return null;
  return (
    <Animated.View entering={FadeIn.duration(Motion.fadeMs)} style={styles.body}>
      <View style={styles.row}>
        {/* Still pictures report no progress; they are done in a moment. */}
        {isAnimated && (
          <Text style={[styles.percent, { color: colors.textPrimary }]}>
            {Math.round((progress?.fraction ?? 0) * 100)} %
          </Text>
        )}
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          {isAnimated ? 'Du kannst die App verlassen.' : 'Gleich fertig …'}
        </Text>
      </View>
      {isAnimated && (
        <PressableScale
          onPress={onCancel}
          pressedScale={Motion.pressScaleDeep}
          accessibilityRole="button"
          style={[styles.cancel, { backgroundColor: colors.segment }]}
        >
          <Text style={[styles.cancelText, { color: colors.textPrimary }]}>Abbrechen</Text>
        </PressableScale>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, justifyContent: 'space-between' },
  row: { minHeight: MAIN_ROW, flexDirection: 'row', alignItems: 'center', gap: Space.md },
  percent: { fontFamily: Fonts.bold, fontSize: FontSize.progress, fontVariant: ['tabular-nums'] },
  hint: { flex: 1, textAlign: 'right', fontFamily: Fonts.regular, fontSize: FontSize.body },
  cancel: { height: ACTION_HEIGHT, borderRadius: Radii.xl, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
});
