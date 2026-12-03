import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { haptic, PressableScale, useDragToSelect, useSlidingIndicator } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  /** Icon before the label; a function gets whether the segment is selected. */
  icon?: React.ReactNode | ((selected: boolean) => React.ReactNode);
}

interface SegmentedTabsProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** 44 for editor tabs, 36 for inline choices (formats, presets). */
  height?: 44 | 36;
  /**
   * Colour of the labels that are not selected: `secondary` for tabs, `primary`
   * when every segment is a real choice to compare (fonts).
   */
  inactiveTone?: 'secondary' | 'primary';
}

const TRACK_PADDING = 3;

/**
 * Equal-width segments with centred labels (editor tabs, format and preset pickers).
 * The selected thumb glides between segments with a spring; a change ticks.
 * The thumb can also be dragged across the segments (rubber band at the ends).
 */
export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  height = 44,
  inactiveTone = 'secondary',
}: SegmentedTabsProps<T>) {
  const { colors } = useTheme();
  const keys = options.map((o) => o.value);
  const thumb = useSlidingIndicator(keys, value);
  const drag = useDragToSelect({
    indicator: thumb,
    keys,
    activeKey: value,
    onSelect: (key) => onChange(key as T),
  });
  return (
    <GestureDetector gesture={drag}>
      <View style={[styles.track, { height, backgroundColor: colors.segment }]} accessibilityRole="tablist">
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            { backgroundColor: colors.segmentOn },
            colors.segmentShadow ? { boxShadow: colors.segmentShadow } : null,
            thumb.style,
          ]}
        />
        {options.map((opt) => {
          const on = opt.value === value;
          return (
            <PressableScale
              key={opt.value}
              onLayout={thumb.onItemLayout(opt.value)}
              onPress={() => {
                if (on) return;
                onChange(opt.value);
                haptic('select');
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={styles.cell}
            >
              {typeof opt.icon === 'function' ? opt.icon(on) : opt.icon}
              <Text
                numberOfLines={1}
                style={[
                  styles.label,
                  {
                    color: on || inactiveTone === 'primary' ? colors.textPrimary : colors.textSecondary,
                    fontFamily: on ? Fonts.semibold : Fonts.medium,
                  },
                ]}
              >
                {opt.label}
              </Text>
            </PressableScale>
          );
        })}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    borderRadius: Radii.pill,
    padding: TRACK_PADDING,
  },
  thumb: {
    position: 'absolute',
    top: TRACK_PADDING,
    bottom: TRACK_PADDING,
    left: 0,
    borderRadius: Radii.pill,
  },
  cell: {
    flex: 1,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: Space.xs,
  },
  label: { fontSize: FontSize.body },
});
