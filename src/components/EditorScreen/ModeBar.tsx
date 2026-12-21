import React, { useEffect, useRef } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Crop, FilmStrip, MagicWand, PencilSimple, Smiley, TextT, UserFocus, type Icon, SpeakerHigh } from '../../icons';
import { IconSwap, PressableScale, useDragToSelect, useSlidingIndicator } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { modeLabel, type EditorMode } from './editorOptions';
import { LAYER_TABS, layerIndex, layerLabel, nextLayerTab } from './text/layerCycle';
import type { LayerTab } from './text/LayerTools';

interface ModeBarProps {
  mode: EditorMode;
  onSelectMode: (mode: EditorMode) => void;
  /** Tabs in order (see `editorModes`). */
  modes: EditorMode[];
  /**
   * Text / Stift / Sticker: the "Text" tab shows this one's icon and word with three dots,
   * and a tap on it while open calls `onSelectMode('text')` again (the editor moves on).
   */
  layerTab?: LayerTab;
  cropPage?: number;
}

export const LAYER_ICONS: Record<LayerTab, Icon> = { text: TextT, pen: PencilSimple, sticker: Smiley };

/** Icon and word of an editor tab; "Text" follows the chosen sub-tab. */
export function modeFace(mode: EditorMode, layerTab?: LayerTab): { Glyph: Icon; label: string } {
  if (mode === 'text' && layerTab) return { Glyph: LAYER_ICONS[layerTab], label: layerLabel(layerTab) };
  return { Glyph: MODE_ICONS[mode], label: modeLabel(mode) };
}

/**
 * Three small dots: which of Text / Stift / Sticker is showing. In the tab bar a row under the
 * icon; `side` (tablet tab rail) stacks them at the right edge of the icon's pill.
 */
export function LayerDots({ tab, active, side = false }: { tab: LayerTab; active: boolean; side?: boolean }) {
  return <ModeDots count={LAYER_TABS.length} index={layerIndex(tab)} active={active} side={side} />;
}

export function ModeDots({ count, index: at, active, side = false }: { count: number; index: number; active: boolean; side?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={side ? styles.dotsSide : styles.dots}>
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={[styles.dot, { backgroundColor: i === at && active ? colors.accent : colors.handle }]}
        />
      ))}
    </View>
  );
}

export const MODE_ICONS: Record<EditorMode, Icon> = {
  crop: Crop,
  text: TextT,
  look: MagicWand,
  cutout: UserFocus,
  trim: FilmStrip,
  sound: SpeakerHigh,
};

const ICON = 20;
/** Tinted pill behind the active icon (like the Android navigation bar). */
const PILL_WIDTH = 52;
const PILL_HEIGHT = 30;
/** Dots for Text / Stift / Sticker. */
const DOT = 4;
const DOT_GAP = 2;

const POP_DOWN_MS = 40;
const POP_UP_MS = 80;

interface ModeTabProps {
  id: EditorMode;
  active: boolean;
  layerTab?: LayerTab;
  cropPage?: number;
  onLayout: (e: LayoutChangeEvent) => void;
  onSelectMode: (mode: EditorMode) => void;
}

const ModeTab: React.FC<ModeTabProps> = ({ id, active, layerTab, cropPage, onLayout, onSelectMode }) => {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const popScale = useSharedValue(1);
  const prevActive = useRef(active);
  const prevCropPage = useRef(cropPage);
  const { Glyph, label } = modeFace(id, layerTab);
  const cycles = (id === 'text' && layerTab != null) || (id === 'crop' && cropPage !== undefined);

  useEffect(() => {
    const becameActive = active && !prevActive.current;
    const cropPageChanged = active && id === 'crop' && cropPage !== prevCropPage.current;
    prevActive.current = active;
    prevCropPage.current = cropPage;
    if (reduceMotion) {
      cancelAnimation(popScale);
      popScale.set(1);
      return;
    }
    if (becameActive || cropPageChanged) {
      cancelAnimation(popScale);
      popScale.set(
        withSequence(
          withTiming(0.92, { duration: POP_DOWN_MS }),
          withTiming(1.06, { duration: POP_UP_MS }),
          withSpring(1, Motion.snap)
        )
      );
    }
  }, [active, cropPage, id, popScale, reduceMotion]);

  const popStyle = useAnimatedStyle(() => ({
    transform: [{ scale: popScale.get() }],
  }));

  const glyph = <Glyph size={ICON} color={active ? colors.accent : colors.textSecondary} weight="bold" />;
  const iconContent =
    id === 'text' || id === 'crop' ? (
      <IconSwap iconKey={`${id}-${label}-${cropPage ?? ''}`} effect="pop">
        {glyph}
      </IconSwap>
    ) : (
      glyph
    );

  return (
    <PressableScale
      onLayout={onLayout}
      onPress={() => {
        if (active && !cycles) return;
        onSelectMode(id);
      }}
      accessibilityRole="tab"
      accessibilityLabel={
        id === 'text' && layerTab ? `${label}, nochmal tippen für ${layerLabel(nextLayerTab(layerTab))}` : label
      }
      accessibilityState={{ selected: active }}
      style={styles.tab}
    >
      <View style={styles.iconBox}>
        <Animated.View pointerEvents="none" style={popStyle}>
          {iconContent}
        </Animated.View>
      </View>
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          {
            color: active ? colors.textPrimary : colors.textSecondary,
            fontFamily: active ? Fonts.semibold : Fonts.medium,
          },
        ]}
      >
        {label}
      </Text>
      {id === 'text' && layerTab ? <LayerDots tab={layerTab} active={active} /> : null}
      {id === 'crop' && cropPage !== undefined ? <ModeDots count={2} index={cropPage} active={active} /> : null}
    </PressableScale>
  );
};

/**
 * Editor tabs at the top of the sheet: equal cells with an icon over a small name. One
 * orange-tinted pill glides behind the active icon; it can also be dragged across the
 * tabs with resistance at the ends.
 */
export const ModeBar: React.FC<ModeBarProps> = ({ mode, onSelectMode, modes, layerTab, cropPage }) => {
  const { colors } = useTheme();
  const indicator = useSlidingIndicator(modes, mode);
  const drag = useDragToSelect({
    indicator,
    keys: modes,
    activeKey: mode,
    onSelect: (key) => onSelectMode(key as EditorMode),
  });

  return (
    <GestureDetector gesture={drag}>
      <View style={[styles.bar, { borderColor: colors.line }]} accessibilityRole="tablist">
        {/* Spans the active cell; the pill sits centred in it behind the icon. */}
        <Animated.View pointerEvents="none" style={[styles.indicator, indicator.style]}>
          <View style={[styles.pill, { backgroundColor: colors.accentSurface }]} />
        </Animated.View>
        {modes.map((id) => (
          <ModeTab
            key={id}
            id={id}
            active={mode === id}
            layerTab={layerTab}
            cropPage={cropPage}
            onLayout={indicator.onItemLayout(id)}
            onSelectMode={onSelectMode}
          />
        ))}
      </View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: Space.xs,
  },
  tab: {
    // Every tab equally wide, whatever the length of its name.
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    alignItems: 'center',
    // Room for the Text / Stift / Sticker dots between icon and word, the same in every tab.
    gap: DOT + DOT_GAP * 2,
    paddingTop: Space.xxs,
  },
  iconBox: { width: PILL_WIDTH, height: PILL_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: FontSize.xs },
  indicator: {
    position: 'absolute',
    left: 0,
    top: Space.xxs,
    alignItems: 'center',
  },
  pill: { width: PILL_WIDTH, height: PILL_HEIGHT, borderRadius: Radii.pill },
  // A row right under the icon's pill, in the gap above the word (every tab has that gap).
  dots: {
    position: 'absolute',
    top: Space.xxs + PILL_HEIGHT + DOT_GAP,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: DOT_GAP,
  },
  // Rail: over the right edge of the pill, so the tab keeps the height of the others.
  dotsSide: {
    position: 'absolute',
    top: Space.xxs + (PILL_HEIGHT - DOT * 3 - 2) / 2,
    right: Space.xs,
    gap: 1,
  },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
});
