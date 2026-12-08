/**
 * Editor on a tablet across: one side panel with everything on the control side (right, or left
 * for left-handers): tab rail at the outer edge, settings column (chat preview on top, the tab's
 * settings below each other, "Weiter" at the bottom) and the handle fixed to its inner edge. Drag
 * the handle toward the edge and the panel slides away with the finger (let go past a third, or
 * tap: it folds in and only the image and the floating handle show); drag it across to move the
 * panel to the other side.
 */
import React, { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { HandSide } from '../../../app/handSide';
import { Eye } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, SideLayout, Space, WideControl, WideEditor } from '../../../theme';
import { ControlSizeProvider } from '../../ui/controlSize';
import { SideHandle } from '../../ui/SideHandle';
import { Text } from '../../ui/Text';
import { ChatPreview } from './ChatPreview';
import { SideRail } from './SideRail';
import type { ChatPreviewState } from './useChatPreview';

interface SidePanelProps extends React.ComponentProps<typeof SideRail> {
  side: HandSide;
  collapsed: boolean;
  onToggle: () => void;
  onSwitchSide: () => void;
  preview: ChatPreviewState;
  /** Tabs with many settings (Text) show the preview as one line that opens the floating preview. */
  previewAsLine: boolean;
  onOpenPreview: () => void;
  /** Orange "Weiter" at the bottom of the column. */
  onDone: () => void;
  /** Low window: the settings may scroll (the only exception to "never scroll"). */
  low: boolean;
  children: React.ReactNode;
}

export function SidePanel({
  side,
  collapsed,
  onToggle,
  onSwitchSide,
  preview,
  previewAsLine,
  onOpenPreview,
  onDone,
  low,
  children,
  ...rail
}: SidePanelProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // How far the panel is pushed toward the edge while the handle is dragged (0 = open).
  const offset = useSharedValue(0);
  const wasCollapsed = useRef(collapsed);
  useEffect(() => {
    // Opening again: slide in from the edge.
    if (wasCollapsed.current && !collapsed) {
      offset.set(PANEL_WIDTH);
      offset.set(withSpring(0, Motion.snap));
    }
    wasCollapsed.current = collapsed;
  }, [collapsed, offset]);
  const outward = side === 'right' ? 1 : -1;
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() * outward }] }));
  const handle = (
    <SideHandle
      side={side}
      onSwitch={onSwitchSide}
      onToggle={onToggle}
      folded={collapsed}
      panelWidth={PANEL_WIDTH}
      offset={offset}
    />
  );
  if (collapsed) {
    // Folded: only the white tab floats over the image, as far from the edge as the image's margin.
    return (
      <View
        pointerEvents="box-none"
        style={[styles.floating, side === 'right' ? styles.floatRight : styles.floatLeft, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      >
        {handle}
      </View>
    );
  }
  const pad = { paddingTop: insets.top + Space.md, paddingBottom: insets.bottom + Space.md };
  const tools = (
    <ControlSizeProvider wide stacked>
      <View style={styles.tools}>{children}</View>
    </ControlSizeProvider>
  );
  const column = (
    <View style={[styles.column, pad, { backgroundColor: colors.sheet }]}>
      {previewAsLine ? (
        <Pressable
          onPress={onOpenPreview}
          accessibilityRole="button"
          style={[styles.line, { backgroundColor: colors.chat }]}
        >
          <Eye size={18} color={colors.textPrimary} weight="bold" />
          <Text style={[styles.lineText, { color: colors.textPrimary }]}>Vorschau im Chat</Text>
        </Pressable>
      ) : (
        <ChatPreview preview={preview} />
      )}
      {low ? (
        // Decided exception (2026-12-08): only in a low window (under 480 dp) may the tools scroll.
        // eslint-disable-next-line sheets/sheet-no-scroll
        <ScrollView style={styles.fill} contentContainerStyle={styles.scrollContent}>
          {tools}
        </ScrollView>
      ) : (
        <View style={[styles.fill, styles.bottom]}>{tools}</View>
      )}
      <PressableScale
        onPress={onDone}
        accessibilityRole="button"
        style={[styles.done, { backgroundColor: colors.accent }]}
      >
        <Text style={[styles.doneText, { color: colors.accentOn }]}>Weiter</Text>
      </PressableScale>
    </View>
  );
  const railView = (
    <View style={[pad, styles.railWrap, { backgroundColor: colors.sheet, borderColor: colors.line }]}>
      <SideRail {...rail} />
    </View>
  );
  return (
    // The panel reaches half a tab over the image (transparent strip), so the whole tab can be touched.
    <Animated.View style={[styles.panel, side === 'right' ? styles.overlapLeft : styles.overlapRight, slide]}>
      {side === 'left' && railView}
      {side === 'right' && <View style={styles.reach} />}
      {column}
      {side === 'left' && <View style={styles.reach} />}
      {side === 'right' && railView}
      {/* Fixed to the inner edge, half over the image; moves with the panel. */}
      <View pointerEvents="box-none" style={[styles.edge, side === 'right' ? styles.edgeLeft : styles.edgeRight]}>
        {handle}
      </View>
    </Animated.View>
  );
}

/** Column plus rail: how far the panel slides out when folded. */
const PANEL_WIDTH = WideEditor.columnWidth + WideEditor.railWidth;

const styles = StyleSheet.create({
  panel: { flexDirection: 'row', zIndex: 2 },
  floating: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center', zIndex: 2 },
  floatRight: { right: SideLayout.foldedInset },
  floatLeft: { left: SideLayout.foldedInset },
  edge: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  edgeLeft: { left: 0 },
  edgeRight: { right: 0 },
  reach: { width: SideLayout.tabWidth / 2 },
  overlapLeft: { marginLeft: -SideLayout.tabWidth / 2 },
  overlapRight: { marginRight: -SideLayout.tabWidth / 2 },
  column: { width: WideEditor.columnWidth, paddingHorizontal: Space.lg, gap: Space.md },
  railWrap: { borderLeftWidth: StyleSheet.hairlineWidth, borderRightWidth: StyleSheet.hairlineWidth },
  fill: { flex: 1 },
  // The column grows from the bottom up, where the thumb is.
  bottom: { justifyContent: 'flex-end' },
  scrollContent: { flexGrow: 1, justifyContent: 'flex-end' },
  tools: { gap: WideControl.rowGap },
  line: {
    height: WideControl.height,
    borderRadius: Radii.control,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.md,
  },
  lineText: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  done: { height: 52, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
  doneText: { fontFamily: Fonts.bold, fontSize: FontSize.xl },
});
