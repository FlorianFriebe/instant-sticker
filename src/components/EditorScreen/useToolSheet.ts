import { useCallback, useEffect, useState } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import { cancelAnimation, Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { haptic } from '../../motion';
import { dragFromVisible } from '../../motion/rubberBand';
import { Motion } from '../../theme';
import { toolSheetTarget } from '../ui/sheetMath';

/**
 * State and gesture for the editor's tool sheet. Dragging the handle or the
 * tab row down collapses the sheet until only the tab names show; dragging up
 * or tapping a tab opens it again. The sheet resists past both ends.
 * `low` (split screen): the open tools would cover the whole picture, so they fold in by themselves
 * and come back once there is room again.
 */
export function useToolSheet(low = false) {
  const [collapsed, setCollapsed] = useState(low);
  /** Folded in by the low window, not by the person. */
  const [autoFolded, setAutoFolded] = useState(low);
  const [wasLow, setWasLow] = useState(low);
  const [sheetHeight, setSheetHeight] = useState(0);
  const [toolsHeight, setToolsHeight] = useState(0);

  /** Distance the sheet travels when it collapses (tools + the gap above them). */
  const travel = useSharedValue(0);
  /** Current translateY of the sheet: 0 = open, travel = collapsed. */
  const offset = useSharedValue(0);
  const start = useSharedValue(0);
  const startTravel = useSharedValue(0);
  const activationY = useSharedValue(0);
  const targetCollapsed = useSharedValue(low);
  const passedThreshold = useSharedValue(false);

  useEffect(() => {
    scheduleOnUI((height: number) => {
      'worklet';
      if (travel.get() === height) return;
      travel.set(height);
      offset.set(targetCollapsed.get() ? height : 0);
    }, toolsHeight);
  }, [toolsHeight, travel, offset, targetCollapsed]);

  const animateTo = useCallback((nextCollapsed: boolean, velocity: number) => {
    'worklet';
    const target = nextCollapsed ? travel.get() : 0;
    const remaining = target - offset.get();
    const towardTarget = remaining * velocity > 0 ? velocity : 0;
    targetCollapsed.set(nextCollapsed);
    offset.set(withSpring(target, { ...Motion.snap, velocity: towardTarget }));
  }, [offset, targetCollapsed, travel]);

  if (wasLow !== low) {
    setWasLow(low);
    setAutoFolded(low && !collapsed);
    if (low) setCollapsed(true);
    else if (autoFolded) setCollapsed(false);
  }
  // The sheet follows when the window (not a finger) folded or opened it.
  useEffect(() => {
    scheduleOnUI((next: boolean) => {
      'worklet';
      if (targetCollapsed.get() !== next) animateTo(next, 0);
    }, collapsed);
  }, [collapsed, animateTo, targetCollapsed]);

  const commit = useCallback((nextCollapsed: boolean) => {
    setCollapsed(nextCollapsed);
    setAutoFolded(false);
    haptic('snap');
  }, []);

  const snapTo = useCallback(
    (nextCollapsed: boolean) => {
      scheduleOnUI(animateTo, nextCollapsed, 0);
      commit(nextCollapsed);
    },
    [animateTo, commit],
  );

  const toggle = useCallback(() => snapTo(!collapsed), [collapsed, snapTo]);
  const expand = useCallback(() => {
    if (collapsed) snapTo(false);
  }, [collapsed, snapTo]);

  const drag = usePanGesture({
    activeOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    failOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    onActivate: (e) => {
      'worklet';
      cancelAnimation(offset);
      start.set(offset.get());
      startTravel.set(travel.get());
      activationY.set(e.translationY);
      passedThreshold.set(false);
    },
    onUpdate: (e) => {
      'worklet';
      const max = travel.get();
      if (max <= 0 || max !== startTravel.get()) return;
      const delta = e.translationY - activationY.get();
      offset.set(dragFromVisible(start.get(), delta, 0, max, max, Motion.rubberBand));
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
      if (max <= 0 || max !== startTravel.get()) return;
      const next = toolSheetTarget(
        targetCollapsed.get(), e.canceled, offset.get() - start.get(), e.velocityY,
        max, Motion.swipeCommitFraction, Motion.swipeCommitVelocity,
      );
      animateTo(next, e.canceled ? 0 : e.velocityY);
      if (!e.canceled) scheduleOnRN(commit, next);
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

  /** Tab row and tools are both laid out: `reservedBottom` is final. */
  const measured = toolsHeight > 0 && sheetHeight > toolsHeight;

  return { measured, collapsed, toggle, expand, drag, sheetStyle, toolsStyle, onSheetHeight, onToolsHeight, reservedBottom };
}
