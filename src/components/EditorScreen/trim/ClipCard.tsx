/**
 * What the tracks of "Trimmen" are drawn from: the orange card of the part that is kept, its white
 * handles (one pair through both rows while picture and sound are linked) and the white line.
 */
import type React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../ThemeContext';
import { Colors, Radii, TrimLayout } from '../../../theme';
import type { Edge } from './trimMath';

interface ClipCardProps {
  left: number;
  width: number;
  top?: number;
  height: number;
  /** Speaker off: grey instead of orange. */
  muted?: boolean;
  /** Handle being held or set: a little wider, with a dark core. */
  active: Edge | null;
  children?: React.ReactNode;
}

export function ClipCard({ left, width, top = 0, height, muted = false, active, children }: ClipCardProps) {
  const { colors } = useTheme();
  const box = { left, width: Math.max(0, width), top, height };
  return (
    <View pointerEvents="none" style={[styles.card, box, { backgroundColor: muted ? colors.handle : colors.accent }]}>
      {children}
      <Handle edge="start" on={active === 'start'} />
      <Handle edge="end" on={active === 'end'} />
    </View>
  );
}

function Handle({ edge, on }: { edge: Edge; on: boolean }) {
  return (
    <View style={[styles.handle, edge === 'start' ? styles.start : styles.end, on && styles.handleOn]}>
      {on ? <View style={styles.core} /> : null}
    </View>
  );
}

/** Plain white line at the current time, through both tracks. */
export function PlayLine({ x }: { x: number }) {
  return <View pointerEvents="none" style={[styles.line, { left: x - TrimLayout.playLine / 2 }]} />;
}

const styles = StyleSheet.create({
  card: { position: 'absolute', borderRadius: Radii.control, overflow: 'hidden' },
  handle: {
    position: 'absolute', top: TrimLayout.handleInset, bottom: TrimLayout.handleInset, width: TrimLayout.handleBar,
    borderRadius: Radii.pill, backgroundColor: Colors.white, boxShadow: `0 0 4px ${Colors.overlay}`,
    alignItems: 'center', justifyContent: 'center',
  },
  start: { left: TrimLayout.handleEdge },
  end: { right: TrimLayout.handleEdge },
  handleOn: { width: TrimLayout.handleBarOn },
  core: { width: TrimLayout.handleCore, height: '70%', borderRadius: Radii.pill, backgroundColor: Colors.accentOn },
  line: {
    position: 'absolute', top: 0, bottom: 0, width: TrimLayout.playLine, backgroundColor: Colors.white,
    boxShadow: `0 0 3px ${Colors.overlay}`,
  },
});
