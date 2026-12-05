import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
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

const UNDERLINE_HEIGHT = 3;

/**
 * Text tabs at the top of the editor sheet; cells share the width by label length. One orange
 * underline glides (and briefly stretches) to the active tab; it can also be
 * dragged across the tabs with resistance at the ends.
 */
export const ModeBar: React.FC<ModeBarProps> = ({ mode, onSelectMode, modes }) => {
  const { colors } = useTheme();
  const underline = useSlidingIndicator(modes, mode);
  const drag = useDragToSelect({
    indicator: underline,
    keys: modes,
    activeKey: mode,
    onSelect: (key) => onSelectMode(key as EditorMode),
  });

  return (
    <GestureDetector gesture={drag}>
      <View style={[styles.bar, { borderColor: colors.line }]} accessibilityRole="tablist">
        {modes.map((id) => {
          const active = mode === id;
          return (
            <PressableScale
              key={id}
              onLayout={underline.onItemLayout(id)}
              onPress={() => {
                if (active) return;
                onSelectMode(id);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={styles.tab}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.label,
                  modes.length > 5 ? styles.labelSmall : null,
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
        <Animated.View
          pointerEvents="none"
          style={[styles.underline, { backgroundColor: colors.accent }, underline.style]}
        />
      </View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tab: {
    // Five tabs: each as wide as its label needs, the rest shared.
    flexGrow: 1,
    flexBasis: 'auto',
    alignItems: 'center',
    paddingTop: Space.sm,
    // Room for the shared underline below the label.
    paddingBottom: Space.sm + UNDERLINE_HEIGHT,
  },
  label: { fontSize: FontSize.body },
  /** Six tabs (videos): a size smaller so every label fits on one line. */
  labelSmall: { fontSize: FontSize.sm },
  underline: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    height: UNDERLINE_HEIGHT,
    borderRadius: Radii.hair,
  },
});
