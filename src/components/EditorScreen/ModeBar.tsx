import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { haptic, PressableScale, useDragToSelect, useSlidingIndicator } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { modeLabel, type EditorMode } from './editorOptions';

interface ModeBarProps {
  mode: EditorMode;
  onSelectMode: (mode: EditorMode) => void;
  /** Animated media get "Trimmen", still images "Freistellen". */
  isAnimated: boolean;
}

const UNDERLINE_HEIGHT = 3;

/**
 * Text tabs at the top of the editor sheet; equal-width cells. One orange
 * underline glides (and briefly stretches) to the active tab; it can also be
 * dragged across the tabs with resistance at the ends.
 */
export const ModeBar: React.FC<ModeBarProps> = ({ mode, onSelectMode, isAnimated }) => {
  const { colors } = useTheme();
  const modes: EditorMode[] = isAnimated
    ? ['crop', 'style', 'text', 'trim']
    : ['crop', 'style', 'text', 'cutout'];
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
                haptic('select');
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={styles.tab}
            >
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
    flex: 1,
    alignItems: 'center',
    paddingTop: Space.sm,
    // Room for the shared underline below the label.
    paddingBottom: Space.sm + UNDERLINE_HEIGHT,
  },
  label: { fontSize: FontSize.body },
  underline: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    height: UNDERLINE_HEIGHT,
    borderRadius: 2,
  },
});
