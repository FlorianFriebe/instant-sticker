import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Text } from '../ui/Text';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import { ArrowUUpLeft } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import { PressableScale, barIn, barOut } from '../../motion';
import Animated from 'react-native-reanimated';

interface UndoBarProps {
  message: string;
  /** When the countdown started (ms) and how long it runs. */
  startedAt: number;
  durationMs: number;
  onUndo: () => void;
}

const SIZE = 28;
const R = 12;
const CIRC = 2 * Math.PI * R;
const TICK_MS = 100;

/** Floating bar after a delete: countdown ring, message and "Rückgängig". */
export function UndoBar({ message, startedAt, durationMs, onUndo }: UndoBarProps) {
  const { colors } = useTheme();
  const [now, setNow] = useState(startedAt);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, []);

  const left = Math.max(0, durationMs - (now - startedAt));
  const seconds = Math.ceil(left / 1000);

  return (
    <Animated.View entering={barIn} exiting={barOut}
      style={[styles.bar, { backgroundColor: colors.inverse }]}
      accessibilityLiveRegion="polite"
    >
      <Svg width={SIZE} height={SIZE}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={colors.inverseTrack} strokeWidth={3} />
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          fill="none"
          stroke={colors.accent}
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray={`${(CIRC * left) / durationMs} ${CIRC}`}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
        <SvgText
          x={SIZE / 2}
          y={SIZE / 2 + 4}
          textAnchor="middle"
          fontSize={FontSize.xs}
          fontFamily={Fonts.bold}
          fill={colors.inverseText}
        >
          {String(seconds)}
        </SvgText>
      </Svg>
      <Text style={[styles.message, { color: colors.inverseText }]} numberOfLines={1}>
        {message}
      </Text>
      <PressableScale
        onPress={onUndo}
        accessibilityRole="button"
        style={[
          styles.action,
          { backgroundColor: colors.accent },
        ]}
      >
        <ArrowUUpLeft size={16} color={colors.accentOn} weight="bold" />
        <Text style={[styles.actionText, { color: colors.accentOn }]}>Rückgängig</Text>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: Space.lg,
    right: Space.lg,
    bottom: BOTTOM_NAV_SPACE + Space.sm,
    paddingVertical: Space.sm,
    paddingRight: Space.sm,
    paddingLeft: Space.lg,
    borderRadius: Radii.xl + 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    elevation: 12,
  },
  message: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  action: {
    height: 44,
    paddingHorizontal: Space.lg + 2,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  actionText: { fontFamily: Fonts.bold, fontSize: FontSize.md },
});
