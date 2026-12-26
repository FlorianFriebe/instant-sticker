/** Lower part of the card once the sticker is saved: the pack goes to WhatsApp, then Home, Zum Pack, WhatsApp. */
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { ArrowsClockwise, Check, House, Stack, WhatsappLogo } from '../../icons';
import { IconSwap, PressableScale, quickGlide } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { Text } from '../ui/Text';
import type { WhatsAppState } from './useWhatsAppStep';

/** Height of the big button, and of the percent row that stands there before. */
export const MAIN_ROW = 60;
/** Height of the three equal buttons, and of "Abbrechen". */
export const ACTION_HEIGHT = 64;

interface SavedPanelProps {
  wa: WhatsAppState;
  /** WhatsApp does not know the pack yet. */
  isNewPack: boolean;
  onSendToWhatsApp: () => void;
  onHome: () => void;
  onOpenPack: () => void;
  onOpenWhatsApp: () => void;
}

export function SavedPanel({ wa, isNewPack, onSendToWhatsApp, onHome, onOpenPack, onOpenWhatsApp }: SavedPanelProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const added = wa === 'added';
  const asking = wa === 'asking';
  const label = added ? 'In WhatsApp aktuell' : isNewPack ? 'Zu WhatsApp hinzufügen' : 'In WhatsApp aktualisieren';

  const morph = useSharedValue(added ? 1 : 0);
  useEffect(() => {
    morph.set(reduceMotion ? Number(added) : quickGlide(added ? 1 : 0));
  }, [added, morph, reduceMotion]);
  const mainFill = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(morph.get(), [0, 1], [colors.accent, colors.successSurface]),
  }));
  const waFill = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(morph.get(), [0, 1], [colors.segment, colors.accent]),
  }));
  const mainText = added ? colors.success : colors.accentOn;
  const waText = added ? colors.accentOn : colors.textPrimary;

  return (
    <Animated.View entering={FadeIn.duration(Motion.fadeMs)} style={styles.body}>
      <PressableScale
        onPress={onSendToWhatsApp}
        disabled={added || asking}
        pressedScale={Motion.pressScaleDeep}
        accessibilityRole={added ? 'text' : 'button'}
        accessibilityLabel={label}
        accessibilityState={{ disabled: added || asking, busy: asking }}
        style={[styles.main, mainFill]}
      >
        {asking ? (
          <ActivityIndicator color={colors.accentOn} size="small" />
        ) : (
          <>
            <IconSwap iconKey={added ? 'done' : 'send'} effect="pop">
              {added ? (
                <Check size={22} color={mainText} weight="bold" />
              ) : isNewPack ? (
                <WhatsappLogo size={22} color={mainText} weight="bold" />
              ) : (
                <ArrowsClockwise size={22} color={mainText} weight="bold" />
              )}
            </IconSwap>
            <Text numberOfLines={1} style={[styles.mainLabel, { color: mainText }]}>{label}</Text>
          </>
        )}
      </PressableScale>
      <View style={styles.actions}>
        <Action label="Startseite" onPress={onHome} icon={<House size={20} color={colors.textPrimary} weight="bold" />} />
        <Action label="Zum Pack" onPress={onOpenPack} icon={<Stack size={20} color={colors.textPrimary} weight="bold" />} />
        <PressableScale
          onPress={onOpenWhatsApp}
          disabled={!added}
          pressedScale={Motion.pressScaleDeep}
          accessibilityRole="button"
          accessibilityLabel="Zu WhatsApp"
          accessibilityState={{ disabled: !added }}
          style={[styles.action, waFill]}
        >
          <View style={[styles.stacked, !added && styles.waiting]}>
            <WhatsappLogo size={20} color={waText} weight="bold" />
            <Text numberOfLines={1} style={[styles.actionLabel, { color: waText }]}>WhatsApp</Text>
          </View>
        </PressableScale>
      </View>
    </Animated.View>
  );
}

function Action({ label, icon, onPress }: { label: string; icon: React.ReactNode; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      pressedScale={Motion.pressScaleDeep}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.action, { backgroundColor: colors.segment }]}
    >
      <View style={styles.stacked}>
        {icon}
        <Text numberOfLines={1} style={[styles.actionLabel, { color: colors.textPrimary }]}>{label}</Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, justifyContent: 'space-between' },
  main: {
    height: MAIN_ROW,
    borderRadius: Radii.pill,
    paddingHorizontal: Space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  mainLabel: { flexShrink: 1, fontFamily: Fonts.semibold, fontSize: FontSize.xl },
  actions: { flexDirection: 'row', gap: Space.sm },
  action: {
    flex: 1,
    height: ACTION_HEIGHT,
    borderRadius: Radii.xl,
    paddingHorizontal: Space.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stacked: { alignItems: 'center', gap: Space.xs },
  waiting: { opacity: 0.35 },
  actionLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
