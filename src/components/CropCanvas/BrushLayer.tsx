/**
 * Touch layer of the "Freistellen" pen: one finger paints or draws a ring, two fingers zoom.
 * The stroke itself is drawn by `CutoutStage`, here only the pen's circle under the finger.
 */
import { useEffect, useRef, useState } from 'react';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import type { BrushStroke } from '../../types';
import type { Box } from './cropMath';
import type { LiveStroke } from './liveStroke';
import { PenRing } from './PenSizeHint';

interface BrushLayerProps {
  imgBox: Box;
  /** Brush diameter on screen (dp). */
  brushSize: number;
  erase: boolean;
  /** "Umkreisen": the inside counts, or only the subject in it. Null = brush line. */
  ring: 'area' | 'subject' | null;
  live: LiveStroke;
  onStroke: (stroke: BrushStroke) => void;
  /** A finger starts or stops painting. */
  onPainting?: (painting: boolean) => void;
  /** Two-finger zoom of the canvas. */
  pinch: {
    onResponderGrant: (event: GestureResponderEvent) => void;
    onResponderMove: (event: GestureResponderEvent) => void;
    onResponderRelease: () => void;
    onResponderTerminate: () => void;
  };
}

/** Skip points closer than this (dp) to keep strokes small. */
const MIN_STEP = 2;
/** Pen circle while drawing a ring (dp). */
const RING_PEN = 6;
/** x,y values of the shortest line that can be a ring. */
const RING_VALUES = 6;

export function BrushLayer({
  imgBox, brushSize, erase, ring, live, onStroke, onPainting, pinch,
}: BrushLayerProps) {
  const points = useRef<number[]>([]);
  /** Page position of this layer's corner, taken when the finger lands. */
  const origin = useRef({ x: 0, y: 0 });
  const pinching = useRef(false);
  const [painting, setPainting] = useState(false);
  const finger = useSharedValue({ x: 0, y: 0 });
  const penSize = ring ? RING_PEN : brushSize;

  const atFinger = useAnimatedStyle(() => {
    const { x, y } = finger.get();
    return { transform: [{ translateX: x - penSize / 2 }, { translateY: y - penSize / 2 }] };
  });

  useEffect(() => () => live.set(null), [live]);
  useEffect(() => {
    onPainting?.(painting);
    return () => onPainting?.(false);
  }, [painting, onPainting]);

  const stroke = (): BrushStroke => {
    const norm = points.current.map((v, i) =>
      i % 2 === 0 ? (v - imgBox.left) / Math.max(1, imgBox.width) : (v - imgBox.top) / Math.max(1, imgBox.height)
    );
    return { erase, radius: penSize / 2 / Math.max(1, imgBox.width, imgBox.height), points: norm, ...(ring ? { mode: ring } : {}) };
  };

  // locationX/Y are relative to whatever view is under the finger right now, so they jump
  // when the finger crosses another view mid-stroke. Page coordinates minus the layer's
  // corner (fixed at touch down) stay in one space for the whole stroke.
  const add = (e: GestureResponderEvent) => {
    const x = e.nativeEvent.pageX - origin.current.x;
    const y = e.nativeEvent.pageY - origin.current.y;
    const p = points.current;
    const n = p.length;
    if (n >= 2 && Math.hypot(x - p[n - 2]!, y - p[n - 1]!) < MIN_STEP) return;
    points.current = [...p, x, y];
    finger.set({ x, y });
    live.set(stroke());
  };

  const cancel = () => {
    points.current = [];
    live.set(null);
    setPainting(false);
  };

  const beginPinch = (e: GestureResponderEvent) => {
    cancel();
    pinching.current = true;
    pinch.onResponderGrant(e);
  };

  const finish = () => {
    if (pinching.current) {
      pinching.current = false;
      pinch.onResponderRelease();
      return;
    }
    const done = points.current.length >= (ring ? RING_VALUES : 2) ? stroke() : null;
    if (done) onStroke(done);
    cancel();
  };

  return (
    <View
      testID="cutout-brush"
      style={StyleSheet.absoluteFill}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        if (e.nativeEvent.touches.length >= 2) {
          beginPinch(e);
          return;
        }
        points.current = [];
        origin.current = {
          x: e.nativeEvent.pageX - e.nativeEvent.locationX,
          y: e.nativeEvent.pageY - e.nativeEvent.locationY,
        };
        setPainting(true);
        add(e);
      }}
      onResponderMove={(e) => {
        if (pinching.current) pinch.onResponderMove(e);
        else if (e.nativeEvent.touches.length >= 2) beginPinch(e);
        else add(e);
      }}
      onResponderRelease={finish}
      onResponderTerminate={() => {
        if (pinching.current) pinch.onResponderTerminate();
        pinching.current = false;
        cancel();
      }}
    >
      {painting ? (
        <Animated.View pointerEvents="none" testID="cutout-pen" style={[styles.pen, atFinger]}>
          <PenRing size={penSize} />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ pen: { position: 'absolute', left: 0, top: 0 } });
