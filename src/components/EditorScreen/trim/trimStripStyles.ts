/** Styles of the trim filmstrip (TrimStrip): handles, frame and thumbnails. */
import { StyleSheet } from 'react-native';
import { Colors, Elevation, Fonts, FontSize, Radii, Space } from '../../../theme';

/** Width of the orange start and end handles. */
export const HANDLE = 18;
const STEP_BUTTON = 40;

/** Layout of the trim filmstrip (TrimStrip). */
export const styles = StyleSheet.create({
  stack: { gap: Space.sm },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headLeft: { flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  headAccent: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
  headValue: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  /** Inset from the sheet edge so handles stay clear of the back-gesture zone. */
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, paddingHorizontal: Space.md },
  stripWrap: { flex: 1 },
  strip: { borderRadius: Radii.md, overflow: 'hidden' },
  thumbs: { position: 'absolute', top: 0, bottom: 0, flexDirection: 'row' },
  thumb: { flex: 1, height: '100%' },
  frameTick: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: Colors.white },
  frameNumber: {
    position: 'absolute',
    bottom: 3,
    fontFamily: Fonts.bold,
    fontSize: FontSize.micro,
    color: Colors.frameNumber,
  },
  dim: { position: 'absolute', top: 0, bottom: 0, backgroundColor: Colors.overlay },
  selection: { position: 'absolute', top: 0, bottom: 0, borderTopWidth: 3, borderBottomWidth: 3 },
  playhead: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 3,
    borderRadius: Radii.hair,
    backgroundColor: Colors.white,
    alignItems: 'center',
    overflow: 'visible',
  },
  /** Round top on a stopped playhead, so it reads as something to grab. */
  playheadKnob: { width: 11, height: 11, marginTop: -2, borderRadius: Radii.pill, backgroundColor: Colors.white },
  handle: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: HANDLE,
    borderRadius: Radii.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xxs,
  },
  handleHeld: { backgroundColor: Colors.accentActive },
  handleRing: { boxShadow: Elevation.handleRing },
  gripLine: { width: 2, height: 14, borderRadius: 1, backgroundColor: Colors.white },
  step: {
    width: STEP_BUTTON,
    height: STEP_BUTTON,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
