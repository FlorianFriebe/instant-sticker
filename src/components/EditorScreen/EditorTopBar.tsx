import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { Text } from '../ui/Text';
import { ArrowArcLeft, ArrowArcRight, CaretLeft, Star } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { GlassButton } from '../ui';
import { PressableScale } from '../../motion';

interface EditorTopBarProps {
  /** Home: asks "Bearbeitung verlassen?" before the editor closes. */
  onHome: () => void;
  onDone: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  /** Star: "Mein Stil" menu. */
  onStyle: () => void;
  /** Left-handed (tablet upright): home on the right, the star on the left. */
  mirrored?: boolean;
  /** Tablet upright: undo and "Weiter" sit at the bottom of the sheet; only home and the star stay here. */
  slim?: boolean;
}

const NUDGE_IN_MS = 55;
const PULSE_IN_MS = 75;

/** Home, undo/redo, the "Mein Stil" star and the orange "Fertig" button; the tab names sit in the sheet below. */
export const EditorTopBar: React.FC<EditorTopBarProps> = ({
  onHome,
  onDone,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onStyle,
  mirrored = false,
  slim = false,
}) => {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const undoRot = useSharedValue(0);
  const redoRot = useSharedValue(0);
  const styleScale = useSharedValue(1);

  useEffect(() => {
    if (!reduceMotion) return;
    cancelAnimation(undoRot);
    cancelAnimation(redoRot);
    cancelAnimation(styleScale);
    undoRot.set(0);
    redoRot.set(0);
    styleScale.set(1);
  }, [reduceMotion, undoRot, redoRot, styleScale]);

  const nudge = (sv: SharedValue<number>, deg: number) => {
    if (reduceMotion) return;
    cancelAnimation(sv);
    sv.set(withSequence(withTiming(deg, { duration: NUDGE_IN_MS }), withSpring(0, Motion.snap)));
  };

  const pulseStyleIcon = () => {
    if (reduceMotion) return;
    cancelAnimation(styleScale);
    styleScale.set(
      withSequence(withTiming(Motion.iconPulseScale, { duration: PULSE_IN_MS }), withSpring(1, Motion.snap))
    );
  };

  const undoStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${undoRot.get()}deg` }] }));
  const redoStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${redoRot.get()}deg` }] }));
  const starStyle = useAnimatedStyle(() => ({ transform: [{ scale: styleScale.get() }] }));

  const step = (label: string, on: boolean, onPress: () => void, icon: React.ReactNode) => (
    <GlassButton
      icon={icon}
      onPress={onPress}
      disabled={!on}
      accessibilityLabel={label}
      size={44}
      style={{ backgroundColor: colors.card }}
    />
  );
  return (
    <View style={[styles.bar, mirrored && styles.mirrored]}>
      <View style={styles.left}>
        <GlassButton
          icon={<CaretLeft size={20} color={colors.textPrimary} weight="bold" />}
          onPress={onHome}
          accessibilityLabel="Bearbeitung verlassen"
          size={44}
          style={{ backgroundColor: colors.card }}
        />
        {!slim &&
          step(
            'Rückgängig',
            canUndo,
            () => {
              nudge(undoRot, -Motion.iconNudgeDeg);
              onUndo();
            },
            <Animated.View pointerEvents="none" style={undoStyle}>
              <ArrowArcLeft size={20} color={colors.textPrimary} weight="bold" />
            </Animated.View>
          )}
        {!slim &&
          step(
            'Wiederholen',
            canRedo,
            () => {
              nudge(redoRot, Motion.iconNudgeDeg);
              onRedo();
            },
            <Animated.View pointerEvents="none" style={redoStyle}>
              <ArrowArcRight size={20} color={colors.textPrimary} weight="bold" />
            </Animated.View>
          )}
      </View>
      <View style={styles.right}>
        <GlassButton
          icon={
            <Animated.View pointerEvents="none" style={starStyle}>
              <Star size={20} color={colors.textPrimary} weight="bold" />
            </Animated.View>
          }
          onPress={() => {
            pulseStyleIcon();
            onStyle();
          }}
          accessibilityLabel="Mein Stil"
          size={44}
          style={{ backgroundColor: colors.card }}
        />
        {!slim && (
          <PressableScale
            onPress={onDone}
            accessibilityRole="button"
            style={[styles.done, { backgroundColor: colors.accent }]}
          >
            <Text style={[styles.doneText, { color: colors.accentOn }]}>Fertig</Text>
          </PressableScale>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  mirrored: { flexDirection: 'row-reverse' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.lg,
    paddingVertical: Space.sm,
  },
  done: {
    height: 44,
    paddingHorizontal: Space.lg + 2,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { fontFamily: Fonts.bold, fontSize: FontSize.lg },
  left: { flexDirection: 'row', gap: Space.sm },
  right: { flexDirection: 'row', gap: Space.sm },
});
