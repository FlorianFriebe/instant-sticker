import { useCallback, useEffect, useState } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import { Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic, rubberBand } from '../../motion';
import { Motion } from '../../theme';

/**
 * State and gesture for the editor's tool sheet. Dragging the handle or the
 * tab row down collapses the sheet until only the tab names show; dragging up
 * or tapping a tab opens it again. The sheet resists past both ends.
 */
export function useToolSheet() {
  const [collapsed, setCollapsed] = useState(false);
  const [sheetHeight, setSheetHeight] = useState(0);
  const [toolsHeight, setToolsHeight] = useState(0);

  /** Distance the sheet travels when it collapses (tools + the gap above them). */
  const travel = useSharedValue(0);
  /** Current translateY of the sheet: 0 = open, travel = collapsed. */
  const offset = useSharedValue(0);
  const start = useSharedValue(0);
  const passedThreshold = useSharedValue(false);

  useEffect(() => {
    travel.set(toolsHeight);
    // Keep a collapsed sheet collapsed when the tools change size (other tab).
    offset.set(collapsed ? toolsHeight : 0);
  }, [toolsHeight, collapsed, travel, offset]);

  const snapTo = useCallback(
    (nextCollapsed: boolean) => {
      setCollapsed(nextCollapsed);
      offset.set(withSpring(nextCollapsed ? travel.get() : 0, Motion.snap));
      haptic('snap');
    },
    [offset, travel],
  );

  const toggle = useCallback(() => snapTo(!collapsed), [collapsed, snapTo]);
  const expand = useCallback(() => {
    if (collapsed) snapTo(false);
  }, [collapsed, snapTo]);

  const drag = usePanGesture({
    activeOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    failOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    onActivate: () => {
      'worklet';
      start.set(offset.get());
      passedThreshold.set(false);
    },
    onUpdate: (e) => {
      'worklet';
      const max = travel.get();
      if (max <= 0) return;
      offset.set(rubberBand(start.get() + e.translationY, 0, max, max, Motion.rubberBand));
      // One tick when the drag crosses the point where release would flip the state.
      const moved = Math.abs(offset.get() - start.get());
      const past = moved > max * Motion.swipeCommitFraction;
      if (past !== passedThreshold.get()) {
        passedThreshold.set(past);
        if (past) scheduleOnRN(haptic, 'threshold');
      }
    },
    onDeactivate: (e) => {
      'worklet';
      const max = travel.get();
      if (max <= 0) return;
      const wasCollapsed = start.get() > max / 2;
      const moved = offset.get() - start.get();
      const far = Math.abs(moved) > max * Motion.swipeCommitFraction;
      const fast = Math.abs(e.velocityY) > Motion.swipeCommitVelocity;
      let next = wasCollapsed;
      if (fast) next = e.velocityY > 0;
      else if (far) next = moved > 0;
      scheduleOnRN(snapTo, next);
    },
  });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));
  // Tools fade out on the way down, so nothing peeks below the tab row.
  const toolsStyle = useAnimatedStyle(() => ({
    opacity: travel.get() > 0 ? interpolate(offset.get(), [0, travel.get()], [1, 0], Extrapolation.CLAMP) : 1,
  }));

  // A pixel or two of rounding while the tools glide is no reason to lay the editor out again.
  const onSheetHeight = useCallback((h: number) => {
    setSheetHeight((prev) => (Math.abs(h - prev) <= 2 ? prev : h));
  }, []);
  const onToolsHeight = useCallback((h: number) => setToolsHeight((prev) => (Math.abs(h - prev) <= 2 ? prev : h)), []);

  /**
   * Space the canvas keeps free at the bottom for the (visible part of the) sheet: the photo
   * always fills the free height down to the sheet's handle, in every tab.
   */
  const reservedBottom = collapsed ? Math.max(0, sheetHeight - toolsHeight) : sheetHeight;

  return { collapsed, toggle, expand, drag, sheetStyle, toolsStyle, onSheetHeight, onToolsHeight, reservedBottom };
}
