/** Content of the floating bottom bar while gallery media is picked: ×, count, main action and "⋯". */
import React from 'react';
import { ActivityIndicator, type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { LabelText } from '../ui/Text';
import { showDialog, showInfo } from '../ui/appDialog';
import { ArrowRight, DotsThree, FilmStrip, X } from '../../icons';
import { AnimatedCount, popIn, PressableScale, shrinkOut } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { NAV_ITEM_HEIGHT } from '../navMetrics';
import type { SelectionBarState } from './selectionBarLogic';

interface GallerySelectionBarProps {
  state: SelectionBarState;
  /** Reports the bar's intrinsic content width so BottomNav can morph smoothly to fit it. */
  onContentWidth?: (width: number) => void;
}

const ICON = 20;
const DISABLED_OPACITY = 0.4;
const BUSY_LABEL = 'Animation wird erstellt …';

/** "⋯": the single-sticker choice (2–10 photos) or the reason why there is no animation. */
function openMore(state: SelectionBarState) {
  const { model, handlers } = state;
  if (model.more === 'single') {
    showDialog({
      title: 'Einzelsticker erstellen',
      message: 'Das erste Foto öffnet sich im Editor, die anderen warten oben unter „Aufnahmen“.',
      buttons: [{ label: 'Einzelsticker erstellen', onPress: handlers.onSingle }, { label: 'Abbrechen', kind: 'secondary' }],
    });
  } else if (model.more === 'hint') {
    showInfo('Animation', model.hint);
  }
}

export const GallerySelectionBar: React.FC<GallerySelectionBarProps> = ({ state, onContentWidth }) => {
  const { colors } = useTheme();
  const { model, busy, handlers } = state;
  const isAnimation = model.primary === 'animation';
  const onPrimary = isAnimation ? handlers.onAnimation : handlers.onSingle;
  const handleLayout = onContentWidth
    ? (e: LayoutChangeEvent) => onContentWidth(Math.ceil(e.nativeEvent.layout.width))
    : undefined;
  return (
    <View style={styles.row} onLayout={handleLayout}>
      <PressableScale
        onPress={handlers.onCancel}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel="Auswahl beenden"
        style={[styles.icon, busy && styles.dimmed]}
      >
        <X size={ICON} color={colors.navText} weight="bold" />
      </PressableScale>
      <View accessibilityLiveRegion="polite" style={styles.countWrap}>
        <AnimatedCount
          value={model.count}
          text={model.label}
          style={[styles.count, { color: colors.navText }]}
        />
      </View>
      <PressableScale
        onPress={onPrimary}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={busy ? BUSY_LABEL : model.primaryA11yLabel}
        accessibilityState={{ busy, disabled: busy }}
        accessibilityHint={isAnimation ? 'Die Fotos werden nacheinander zu einem animierten Sticker' : undefined}
        style={[styles.primary, { backgroundColor: colors.navAccent }]}
      >
        {busy ? (
          <ActivityIndicator size="small" color={colors.navAccentOn} />
        ) : isAnimation ? (
          <FilmStrip size={ICON} color={colors.navAccentOn} weight="bold" />
        ) : null}
        <LabelText style={[styles.primaryText, { color: colors.navAccentOn }]}>
          {busy ? BUSY_LABEL : model.primaryLabel}
        </LabelText>
        {!busy && !isAnimation ? <ArrowRight size={ICON} color={colors.navAccentOn} weight="bold" /> : null}
      </PressableScale>
      {model.more && !busy ? (
        <Animated.View entering={popIn} exiting={shrinkOut}>
          <PressableScale
            onPress={() => openMore(state)}
            accessibilityRole="button"
            accessibilityLabel="Mehr Optionen"
            accessibilityHint={model.more === 'single' ? 'Einzelsticker erstellen' : 'Warum es keine Animation gibt'}
            style={styles.icon}
          >
            <DotsThree size={ICON} color={colors.navText} weight="bold" />
          </PressableScale>
        </Animated.View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: Space.xs, flexShrink: 1 },
  icon: {
    width: NAV_ITEM_HEIGHT,
    height: NAV_ITEM_HEIGHT,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: { opacity: DISABLED_OPACITY },
  countWrap: { flexShrink: 1 },
  count: { paddingHorizontal: Space.xs, fontFamily: Fonts.semibold, fontSize: FontSize.md },
  primary: {
    height: NAV_ITEM_HEIGHT,
    paddingHorizontal: Space.lg,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    flexShrink: 1,
  },
  primaryText: { flexShrink: 1, fontFamily: Fonts.bold, fontSize: FontSize.md },
});
