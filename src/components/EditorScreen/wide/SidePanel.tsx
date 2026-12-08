/**
 * Editor on a tablet across: one side panel with everything on the control side (right, or left
 * for left-handers): tab rail at the outer edge, settings column (chat preview on top, the tab's
 * settings below each other, "Weiter" at the bottom) and the handle on the inner edge. Drag the
 * handle to the edge or tap it to fold the panel in (only the image shows); drag it across to
 * move the panel to the other side.
 */
import type React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { HandSide } from '../../../app/handSide';
import { Eye } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space, WideControl, WideEditor } from '../../../theme';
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
  const handle = <SideHandle side={side} onSwitch={onSwitchSide} onToggle={onToggle} />;
  if (collapsed) {
    // Only a small grip at the edge stays; the image gets the whole width.
    return <View style={[styles.grip, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>{handle}</View>;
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
    <View style={styles.panel}>
      {side === 'left' && railView}
      {side === 'right' && handle}
      {column}
      {side === 'left' && handle}
      {side === 'right' && railView}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flexDirection: 'row' },
  grip: { justifyContent: 'center' },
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
