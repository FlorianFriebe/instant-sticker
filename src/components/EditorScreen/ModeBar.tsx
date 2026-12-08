import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { Crop, FilmStrip, MagicWand, TextT, UserFocus, type Icon } from '../../icons';
import { PressableScale, useDragToSelect, useSlidingIndicator } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { modeLabel, type EditorMode } from './editorOptions';

interface ModeBarProps {
  mode: EditorMode;
  onSelectMode: (mode: EditorMode) => void;
  /** Tabs in order (see `editorModes`). */
  modes: EditorMode[];
}

export const MODE_ICONS: Record<EditorMode, Icon> = {
  crop: Crop,
  text: TextT,
  look: MagicWand,
  cutout: UserFocus,
  trim: FilmStrip,
};

const ICON = 20;
/** Tinted pill behind the active icon (like the Android navigation bar). */
const PILL_WIDTH = 52;
const PILL_HEIGHT = 30;

/**
 * Editor tabs at the top of the sheet: equal cells with an icon over a small name. One
 * orange-tinted pill glides behind the active icon; it can also be dragged across the
 * tabs with resistance at the ends.
 */
export const ModeBar: React.FC<ModeBarProps> = ({ mode, onSelectMode, modes }) => {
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
        {modes.map((id) => {
          const active = mode === id;
          const Glyph = MODE_ICONS[id];
          return (
            <PressableScale
              key={id}
              onLayout={indicator.onItemLayout(id)}
              onPress={() => {
                if (active) return;
                onSelectMode(id);
              }}
              accessibilityRole="tab"
              accessibilityLabel={modeLabel(id)}
              accessibilityState={{ selected: active }}
              style={styles.tab}
            >
              <View style={styles.iconBox}>
                <Glyph size={ICON} color={active ? colors.accent : colors.textSecondary} weight="bold" />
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
                {modeLabel(id)}
              </Text>
            </PressableScale>
          );
        })}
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
    gap: Space.xxs,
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
});
