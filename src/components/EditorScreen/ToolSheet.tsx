import React from 'react';
import { type LayoutChangeEvent, Pressable, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, type PanGesture } from 'react-native-gesture-handler';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { TabContent } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Radii, Space } from '../../theme';
import type { EditorMode } from './editorOptions';
import { ModeBar } from './ModeBar';

interface ToolSheetProps {
  mode: EditorMode;
  onSelectMode: (mode: EditorMode) => void;
  isAnimated: boolean;
  collapsed: boolean;
  onToggle: () => void;
  onExpand: () => void;
  drag: PanGesture;
  sheetStyle: AnimatedStyle<ViewStyle>;
  toolsStyle: AnimatedStyle<ViewStyle>;
  onSheetLayout: (e: LayoutChangeEvent) => void;
  onToolsLayout: (e: LayoutChangeEvent) => void;
  /** -1, 0 or 1: side the new tab's tools slide in from. */
  direction: number;
  children: React.ReactNode;
}

const HANDLE_WIDTH = 40;
const HANDLE_HEIGHT = 5;
/** Long tabs (Text with colour picker) scroll inside the sheet instead of hiding the canvas. */
const TOOLS_MAX_HEIGHT = 380;

/** Editor tools as a bottom sheet with a grab handle; collapses to the tab row. */
export const ToolSheet: React.FC<ToolSheetProps> = ({
  mode,
  onSelectMode,
  isAnimated,
  collapsed,
  onToggle,
  onExpand,
  drag,
  sheetStyle,
  toolsStyle,
  onSheetLayout,
  onToolsLayout,
  direction,
  children,
}) => {
  const { colors } = useTheme();
  return (
    <Animated.View
      onLayout={onSheetLayout}
      style={[styles.sheet, { backgroundColor: colors.sheet }, sheetStyle]}
    >
      <GestureDetector gesture={drag}>
        <View>
          <Pressable
            onPress={onToggle}
            accessibilityRole="button"
            accessibilityLabel={collapsed ? 'Werkzeuge aufklappen' : 'Werkzeuge einklappen'}
            hitSlop={Space.md}
            style={styles.handleZone}
          >
            <View style={[styles.handle, { backgroundColor: colors.handle }]} />
          </Pressable>
          <ModeBar
            mode={mode}
            onSelectMode={(m) => {
              onSelectMode(m);
              onExpand();
            }}
            isAnimated={isAnimated}
          />
        </View>
      </GestureDetector>
      <Animated.View
        onLayout={onToolsLayout}
        style={[styles.toolsWrap, toolsStyle]}
        pointerEvents={collapsed ? 'none' : 'auto'}
      >
        <ScrollView
          style={styles.toolScroll}
          contentContainerStyle={styles.toolPanel}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TabContent tabKey={mode} direction={direction}>
            {children}
          </TabContent>
        </ScrollView>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: Radii.sheet,
    borderTopRightRadius: Radii.sheet,
    paddingHorizontal: Space.lg,
    paddingTop: Space.sm,
    paddingBottom: Space.xl,
  },
  handleZone: {
    alignItems: 'center',
    paddingBottom: Space.md + Space.xs,
  },
  handle: {
    width: HANDLE_WIDTH,
    height: HANDLE_HEIGHT,
    borderRadius: Radii.pill,
  },
  toolsWrap: {
    // The gap above the tools belongs to the collapsing part.
    paddingTop: Space.md,
  },
  toolScroll: {
    maxHeight: TOOLS_MAX_HEIGHT,
  },
  toolPanel: {
    paddingTop: Space.xs,
  },
});
