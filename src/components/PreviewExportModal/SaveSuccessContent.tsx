import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { Text } from '../ui/Text';
import { ChatCircle, Check, House, SquaresFour, Trash } from '../../icons';
import { haptic, IconSwap, PressableScale, quickGlide } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, MAX_FONT_SCALE, Motion, Radii, Space } from '../../theme';
import type { CreateStickerResult } from '../../types';
import { Button } from '../ui';
import { SavedHero } from './SavedHero';

interface SaveSuccessContentProps {
  result: CreateStickerResult;
  /** Stickers in the pack including the new one (drives the counter, E3). */
  countAfter: number;
  frames: string[];
  activeFrameIdx: number;
  canDeleteOriginal: boolean;
  originalDeleted: boolean;
  onOpenWhatsApp: () => void;
  /** Opens WhatsApp's "add pack" dialog; resolves true once WhatsApp confirms. */
  onAddToWhatsApp: () => Promise<boolean>;
  /** Closes the editor and goes back to the main screen. */
  onHome: () => void;
  /** Closes the editor and opens the pack the sticker went into. */
  onOpenPack: () => void;
  onDeleteOriginal: () => void;
}

type WaState = 'idle' | 'asking' | 'added' | 'declined';

/**
 * Steps 2 and 3 of the save sheet: the sticker large, then two numbered
 * buttons. ① sends the pack to WhatsApp (add or update) and always comes
 * first; ② "Zu WhatsApp" only lights up once WhatsApp has taken the pack.
 */
export const SaveSuccessContent: React.FC<SaveSuccessContentProps> = ({
  result,
  countAfter,
  frames,
  activeFrameIdx,
  canDeleteOriginal,
  originalDeleted,
  onOpenWhatsApp,
  onAddToWhatsApp,
  onHome,
  onOpenPack,
  onDeleteOriginal,
}) => {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  // Even a pack WhatsApp already has is sent again first: WhatsApp often misses the new sticker otherwise.
  const [wa, setWa] = useState<WaState>('idle');
  const inWhatsApp = wa === 'added';
  const isNew = result.needsWhatsAppActivation;
  const step1Label = inWhatsApp
    ? (isNew ? 'In WhatsApp hinzugefügt' : 'In WhatsApp aktualisiert')
    : (isNew ? 'In WhatsApp hinzufügen' : 'Pack aktualisieren');

  const morph = useSharedValue(inWhatsApp ? 1 : 0);
  const step2Wake = useSharedValue(1);
  const prevInWa = useRef(inWhatsApp);

  useEffect(() => {
    if (prevInWa.current === inWhatsApp) {
      if (reduceMotion) {
        cancelAnimation(morph);
        morph.set(inWhatsApp ? 1 : 0);
        cancelAnimation(step2Wake);
        step2Wake.set(1);
      }
      return;
    }
    const target = inWhatsApp ? 1 : 0;
    cancelAnimation(morph);
    morph.set(reduceMotion ? target : quickGlide(target));
    if (inWhatsApp && !reduceMotion) {
      cancelAnimation(step2Wake);
      step2Wake.set(STEP2_WAKE_SCALE);
      step2Wake.set(quickGlide(1));
    } else if (reduceMotion) {
      cancelAnimation(step2Wake);
      step2Wake.set(1);
    }
    prevInWa.current = inWhatsApp;
  }, [inWhatsApp, reduceMotion, morph, step2Wake]);

  const step1SurfaceStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(morph.get(), [0, 1], [colors.accent, colors.successSurface]),
  }));
  const step1BadgeStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(morph.get(), [0, 1], [colors.accentOn, colors.success]),
  }));
  const step1TextStyle = useAnimatedStyle(() => ({
    color: interpolateColor(morph.get(), [0, 1], [colors.accentOn, colors.success]),
  }));

  const step2WrapStyle = useAnimatedStyle(() => ({
    opacity: interpolate(morph.get(), [0, 1], [DISABLED_OPACITY, 1]),
    transform: [{ scale: step2Wake.get() }],
  }));
  const step2SurfaceStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(morph.get(), [0, 1], [colors.segment, colors.accent]),
  }));
  const step2BadgeStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(morph.get(), [0, 1], [colors.handle, colors.accentOn]),
  }));
  const step2NumTextStyle = useAnimatedStyle(() => ({
    color: interpolateColor(morph.get(), [0, 1], [colors.textSecondary, colors.accent]),
  }));
  const step2TextStyle = useAnimatedStyle(() => ({
    color: interpolateColor(morph.get(), [0, 1], [colors.textPrimary, colors.accentOn]),
  }));
  const step2IdleIconStyle = useAnimatedStyle(() => ({ opacity: 1 - morph.get() }));
  const step2ActiveIconStyle = useAnimatedStyle(() => ({ opacity: morph.get() }));

  const add = async () => {
    setWa('asking');
    const ok = await onAddToWhatsApp().catch(() => false);
    if (ok) haptic('success');
    setWa(ok ? 'added' : 'declined');
  };

  return (
    <>
      <View style={styles.hero}>
        <SavedHero
          packName={result.packName}
          countAfter={countAfter}
          frames={frames}
          activeFrameIdx={activeFrameIdx}
        />
        {wa === 'declined' && (
          <Text style={[styles.caption, { color: colors.textSecondary }]}>
            WhatsApp hat das Pack nicht übernommen. Nochmal versuchen?
          </Text>
        )}
      </View>

      <View style={wa === 'asking' ? styles.disabled : undefined}>
        <PressableScale
          onPress={add}
          disabled={wa === 'asking' || inWhatsApp}
          pressedScale={Motion.pressScaleDeep}
          accessibilityRole={inWhatsApp ? 'text' : 'button'}
          accessibilityLabel={step1Label}
          accessibilityState={{ disabled: wa === 'asking' || inWhatsApp, busy: wa === 'asking' }}
          style={[styles.pill, step1SurfaceStyle]}
        >
          {wa === 'asking' ? (
            <ActivityIndicator color={colors.accentOn} size="small" />
          ) : (
            <View style={styles.pillRow}>
              <Animated.View style={[styles.num, step1BadgeStyle]}>
                <IconSwap iconKey={inWhatsApp ? 'done' : 'step'} effect="pop">
                  {inWhatsApp ? (
                    <Check size={14} color={colors.accentOn} weight="bold" />
                  ) : (
                    <Text style={[styles.numText, { color: colors.accent }]}>1</Text>
                  )}
                </IconSwap>
              </Animated.View>
              <Animated.Text
                maxFontSizeMultiplier={MAX_FONT_SCALE}
                numberOfLines={1}
                style={[styles.pillLabel, step1TextStyle]}
              >
                {step1Label}
              </Animated.Text>
            </View>
          )}
        </PressableScale>
      </View>

      <Animated.View style={step2WrapStyle}>
        <PressableScale
          onPress={onOpenWhatsApp}
          disabled={!inWhatsApp}
          pressedScale={Motion.pressScaleDeep}
          accessibilityRole="button"
          accessibilityLabel="Zu WhatsApp"
          accessibilityState={{ disabled: !inWhatsApp }}
          style={[styles.pill, step2SurfaceStyle]}
        >
          <View style={styles.pillRow}>
            <View style={styles.row2}>
              <Animated.View style={[styles.num, step2BadgeStyle]}>
                <Animated.Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.numText, step2NumTextStyle]}>
                  2
                </Animated.Text>
              </Animated.View>
              <View>
                <Animated.View style={step2IdleIconStyle}>
                  <ChatCircle size={20} color={colors.textPrimary} weight="bold" />
                </Animated.View>
                <Animated.View pointerEvents="none" style={[styles.iconOverlay, step2ActiveIconStyle]}>
                  <ChatCircle size={20} color={colors.accentOn} weight="bold" />
                </Animated.View>
              </View>
            </View>
            <Animated.Text
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              numberOfLines={1}
              style={[styles.pillLabel, step2TextStyle]}
            >
              Zu WhatsApp
            </Animated.Text>
          </View>
        </PressableScale>
      </Animated.View>
      <View style={styles.row}>
        <Button
          label="Home"
          variant="secondary"
          onPress={onHome}
          icon={<House size={14} color={colors.textPrimary} weight="bold" />}
          style={styles.flex}
        />
        <Button
          label="Zum Pack"
          variant="secondary"
          onPress={onOpenPack}
          icon={<SquaresFour size={14} color={colors.textPrimary} weight="bold" />}
          style={styles.flex}
        />
      </View>
      {canDeleteOriginal && (
        <Button
          label={originalDeleted ? 'Original gelöscht' : 'Original löschen'}
          variant="text"
          height={40}
          onPress={onDeleteOriginal}
          disabled={originalDeleted}
          icon={
            originalDeleted ? (
              <Check size={14} color={colors.textSecondary} weight="bold" />
            ) : (
              <Trash size={14} color={colors.textSecondary} />
            )
          }
        />
      )}
    </>
  );
};

const STEP = 24;
const PILL_H = 52;
const DISABLED_OPACITY = 0.4;
const STEP2_WAKE_SCALE = 0.985;

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: Space.sm, paddingTop: Space.sm },
  caption: { marginTop: Space.xs, fontFamily: Fonts.regular, fontSize: FontSize.md, textAlign: 'center' },
  disabled: { opacity: DISABLED_OPACITY },
  pill: {
    height: PILL_H,
    borderRadius: Radii.pill,
    paddingHorizontal: Space.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  pillLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  num: { width: STEP, height: STEP, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
  numText: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
  row2: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  iconOverlay: { position: 'absolute', left: 0, top: 0 },
  row: { flexDirection: 'row', gap: Space.sm },
  flex: { flex: 1 },
});
