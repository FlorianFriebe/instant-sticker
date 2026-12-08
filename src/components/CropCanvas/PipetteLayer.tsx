/** Pipette on the canvas: touch or drag over the picture, a loupe shows the colour, letting go takes it. */
import { useRef, useState } from 'react';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';
import { Colors, Elevation, Radii } from '../../theme';
import { haptic } from '../../motion';

interface PipetteLayerProps {
  imgBox: { left: number; top: number; width: number; height: number };
  /** Reads the colour at a point of the picture (0..1). */
  sample: (nx: number, ny: number) => Promise<string>;
  onPick: (hex: string) => void;
}

/** Loupe size and how far above the finger it floats, so the finger does not hide it. */
const LOUPE = 56;
const LOUPE_LIFT = 72;
const DOT = 10;

/**
 * Covers the canvas while the pipette is on. Samples are asked one at a time; points
 * that came in meanwhile are skipped except the newest.
 */
export function PipetteLayer({ imgBox, sample, onPick }: PipetteLayerProps) {
  const origin = useRef({ x: 0, y: 0 });
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const [hex, setHex] = useState<string | null>(null);
  const inFlight = useRef<Promise<string | null> | null>(null);
  const next = useRef<{ nx: number; ny: number } | null>(null);
  const last = useRef<string | null>(null);

  const norm = (x: number, y: number) => ({
    nx: Math.min(1, Math.max(0, (x - imgBox.left) / imgBox.width)),
    ny: Math.min(1, Math.max(0, (y - imgBox.top) / imgBox.height)),
  });

  const run = (p: { nx: number; ny: number }): Promise<string | null> => {
    const job = sample(p.nx, p.ny)
      .then((c) => {
        if (c !== last.current) haptic('tick');
        last.current = c;
        setHex(c);
        return c;
      })
      .catch(() => null)
      .finally(() => {
        inFlight.current = null;
        const queued = next.current;
        next.current = null;
        if (queued) inFlight.current = run(queued);
      });
    return job;
  };

  const ask = (x: number, y: number) => {
    setAt({ x, y });
    const p = norm(x, y);
    if (inFlight.current) next.current = p;
    else inFlight.current = run(p);
  };

  const point = (e: GestureResponderEvent) => ({
    x: e.nativeEvent.pageX - origin.current.x,
    y: e.nativeEvent.pageY - origin.current.y,
  });

  const release = async (e: GestureResponderEvent) => {
    const { x, y } = point(e);
    next.current = null;
    if (inFlight.current) await inFlight.current;
    const final = await sample(norm(x, y).nx, norm(x, y).ny).catch(() => last.current);
    setAt(null);
    if (final) {
      haptic('snap');
      onPick(final);
    }
  };

  return (
    <View
      style={StyleSheet.absoluteFill}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        const { pageX, pageY, locationX, locationY } = e.nativeEvent;
        origin.current = { x: pageX - locationX, y: pageY - locationY };
        ask(locationX, locationY);
      }}
      onResponderMove={(e) => {
        const p = point(e);
        ask(p.x, p.y);
      }}
      onResponderRelease={(e) => void release(e)}
      onResponderTerminate={() => setAt(null)}
      accessibilityLabel="Pipette: ins Bild tippen, um eine Farbe zu nehmen"
    >
      {at ? (
        <>
          <View pointerEvents="none" style={[styles.dot, { left: at.x - DOT / 2, top: at.y - DOT / 2 }]} />
          <View
            pointerEvents="none"
            style={[
              styles.loupe,
              { left: at.x - LOUPE / 2, top: Math.max(0, at.y - LOUPE_LIFT - LOUPE / 2) },
              hex ? { backgroundColor: hex } : null,
            ]}
          />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loupe: {
    position: 'absolute',
    width: LOUPE,
    height: LOUPE,
    borderRadius: Radii.pill,
    borderWidth: 3,
    borderColor: Colors.white,
    boxShadow: Elevation.loupe,
  },
  dot: {
    position: 'absolute',
    width: DOT,
    height: DOT,
    borderRadius: Radii.pill,
    borderWidth: 2,
    borderColor: Colors.white,
  },
});
