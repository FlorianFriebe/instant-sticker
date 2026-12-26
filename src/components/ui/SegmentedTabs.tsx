import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useLabelSize } from './narrow';
import { PressableScale, type SlidingIndicator, useDragToSelect, useSlidingIndicator } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space, ToolGrid } from '../../theme';

export interface SegmentOption<T extends string> {
  value: T;
  /** Empty = icon only; then give `a11y`. */
  label: string;
  /** Spoken name when the segment shows only its icon. */
  a11y?: string;
  /** Icon before the label; a function gets whether the segment is selected. */
  icon?: React.ReactNode | ((selected: boolean) => React.ReactNode);
}

interface SegmentedTabsProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** 44 for full-size tabs, 40 for editor grid headers, 36 for inline choices. */
  height?: 44 | typeof ToolGrid.headHeight | 36;
  /**
   * Colour of the labels that are not selected: `secondary` for tabs, `primary`
   * when every segment is a real choice to compare (fonts).
   */
  inactiveTone?: 'secondary' | 'primary';
  /** `control`: corners like the editor buttons (`Radii.control`), for the editor's sub-tab bars (#339). */
  shape?: 'pill' | 'control';
  /** Shared thumb, when the same tabs are drawn twice and have to look like one (Packs: both lists carry the switch). */
  thumb?: SlidingIndicator;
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
  shape = 'pill',
  thumb: sharedThumb,
}: SegmentedTabsProps<T>) {
  // Inner corners follow the editor buttons; the track runs parallel around them.
  const inner = shape === 'control' ? Radii.control : Radii.pill;
  const outer = shape === 'control' ? Radii.control + TRACK_PADDING : Radii.pill;
  const { colors } = useTheme();
  const fit = useLabelSize();
  const keys = options.map((o) => o.value);
  const ownThumb = useSlidingIndicator(keys, value);
  const thumb = sharedThumb ?? ownThumb;
  const drag = useDragToSelect({
    indicator: thumb,
    keys,
    activeKey: value,
    onSelect: (key) => onChange(key as T),
  });
  return (
    <GestureDetector gesture={drag}>
      <View style={[styles.track, { height, borderRadius: outer, backgroundColor: colors.segment }]} accessibilityRole="tablist">
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            { borderRadius: inner, backgroundColor: colors.segmentOn },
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
              }}
              accessibilityRole="tab"
              accessibilityLabel={opt.a11y}
              accessibilityState={{ selected: on }}
              style={[styles.cell, { borderRadius: inner }]}
            >
              {typeof opt.icon === 'function' ? opt.icon(on) : opt.icon}
              {opt.label ? (
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    {
                      color: on || inactiveTone === 'primary' ? colors.textPrimary : colors.textSecondary,
                      fontFamily: on ? Fonts.semibold : Fonts.medium,
                      fontSize: fit(FontSize.body),
                    },
                  ]}
                >
                  {opt.label}
                </Text>
              ) : null}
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
  label: { flexShrink: 1 },
});
