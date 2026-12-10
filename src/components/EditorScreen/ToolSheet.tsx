import React, { useRef } from 'react';
import { type LayoutChangeEvent, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, type PanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { type AnimatedStyle, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { glide, TabContent } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { EditorLayout, Radii, SheetLayout, Space } from '../../theme';
import type { EditorMode } from './editorOptions';
import { ModeBar } from './ModeBar';
import type { LayerTab } from './text/LayerTools';

interface ToolSheetProps {
  mode: EditorMode;
  onSelectMode: (mode: EditorMode) => void;
  /** Tabs in order (see `editorModes`). */
  modes: EditorMode[];
  /** Text / Stift / Sticker shown on the "Text" tab (see `ModeBar`). */
  layerTab?: LayerTab;
  collapsed: boolean;
  onToggle: () => void;
  onExpand: () => void;
  drag: PanGesture;
  sheetStyle: AnimatedStyle<ViewStyle>;
  toolsStyle: AnimatedStyle<ViewStyle>;
  /** Height of the whole sheet and of its tools part, as they are once a glide has ended. */
  onSheetHeight: (height: number) => void;
  onToolsHeight: (height: number) => void;
  /** -1, 0 or 1: side the new tab's tools slide in from. */
  direction: number;
  /** Height of every tab's tools (default `EditorLayout.toolsHeight`; tablet upright its own). */
  toolsHeight?: number;
  /** Shown at the right end of the handle strip (tablet: "Vorschau"). */
  accessory?: React.ReactNode;
  /** Below the tools (tablet upright: undo and "Weiter"). */
  footer?: React.ReactNode;
  children: React.ReactNode;
}


/** Editor tools as a bottom sheet with a grab handle; collapses to the tab row. */
export const ToolSheet: React.FC<ToolSheetProps> = ({
  mode,
  onSelectMode,
  modes,
  layerTab,
  collapsed,
  onToggle,
  onExpand,
  drag,
  sheetStyle,
  toolsStyle,
  onSheetHeight,
  onToolsHeight,
  direction,
  toolsHeight = EditorLayout.toolsHeight,
  accessory,
  footer,
  children,
}) => {
  // Height of the tools, gliding when another tab (or sub-tab) is taller or shorter. -1 = not measured yet.
  const panelHeight = useSharedValue(-1);
  const morphStyle = useAnimatedStyle(() => {
    const h = panelHeight.get();
    return h < 0 ? {} : { height: h };
  });
  // Height the panel glides to. The sheet reports its size as if the glide were done, so the
  // editor above re-lays out once per tab switch instead of on every frame of the glide.
  const panelTarget = useRef(-1);
  const onPanelLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    const first = panelHeight.get() < 0;
    panelTarget.current = h;
    panelHeight.set(first ? h : glide(h));
  };
  const settled = (measured: number) => {
    const now = panelHeight.get();
    if (now < 0 || panelTarget.current < 0) return measured;
    return Math.round(measured - now + panelTarget.current);
  };
  const reportSheet = (e: LayoutChangeEvent) => onSheetHeight(settled(e.nativeEvent.layout.height));
  const reportTools = (e: LayoutChangeEvent) => onToolsHeight(settled(e.nativeEvent.layout.height));
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // The handle is part of the drag area; a tap on it (no movement) toggles.
  // RNGH handles both, so the tap never fights the drag.
  const tap = useTapGesture({
    onActivate: () => {
      'worklet';
      scheduleOnRN(onToggle);
    },
  });
  return (
    <Animated.View
      onLayout={reportSheet}
      style={[styles.sheet, { backgroundColor: colors.sheet, paddingBottom: insets.bottom + Space.xl }, sheetStyle]}
    >
      <GestureDetector gesture={drag}>
        <View>
          <GestureDetector gesture={tap}>
            <View
              accessible
              accessibilityRole="button"
              accessibilityLabel={collapsed ? 'Werkzeuge aufklappen' : 'Werkzeuge einklappen'}
              accessibilityActions={[{ name: 'activate' }]}
              onAccessibilityAction={onToggle}
              style={styles.handleZone}
            >
              <View style={[styles.handle, { backgroundColor: colors.handle }]} />
            </View>
          </GestureDetector>
          {accessory ? <View style={styles.accessory}>{accessory}</View> : null}
          <ModeBar
            mode={mode}
            onSelectMode={(m) => {
              onSelectMode(m);
              onExpand();
            }}
            modes={modes}
            layerTab={layerTab}
          />
        </View>
      </GestureDetector>
      <Animated.View
        onLayout={reportTools}
        style={[styles.toolsWrap, toolsStyle]}
        pointerEvents={collapsed ? 'none' : 'auto'}
      >
        {/* One fixed height for every tab (as tall as "Text"): switching tabs never changes the sheet. */}
        <Animated.View style={[styles.morph, morphStyle]}>
          <View testID="tool-panel" style={[styles.toolPanel, { height: toolsHeight }]} onLayout={onPanelLayout}>
            <TabContent tabKey={mode} direction={direction} style={styles.fill}>
              {children}
            </TabContent>
          </View>
        </Animated.View>
        {footer}
      </Animated.View>
      <View pointerEvents="none" style={[styles.filler, { backgroundColor: colors.sheet }]} />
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
  },
  handleZone: {
    // Full-width strip so the handle is easy to hit.
    height: SheetLayout.grabZone,
    marginTop: -Space.sm,
    marginBottom: -Space.sm,
    marginHorizontal: -Space.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accessory: { position: 'absolute', top: -Space.xs, right: 0 },
  handle: {
    width: SheetLayout.handleWidth,
    height: SheetLayout.handleHeight,
    borderRadius: Radii.pill,
  },
  toolsWrap: {
    // The gap above the tools belongs to the collapsing part.
    paddingTop: Space.md,
  },
  morph: { overflow: 'hidden' },
  toolPanel: {
    // Measured at its own height inside the gliding box above.
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: EditorLayout.toolsHeight,
    paddingTop: Space.xs,
  },
  fill: { flex: 1 },
  filler: {
    // Pulled up past "open", the sheet colour continues instead of showing the canvas.
    position: 'absolute',
    left: 0,
    right: 0,
    // Not `top: '100%'`: React Native resolves that against the height minus
    // padding, so the filler covered the bottom of the content.
    bottom: -SheetLayout.filler,
    height: SheetLayout.filler,
  },
});
