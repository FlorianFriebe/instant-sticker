/** Styles of the trim filmstrip (TrimStrip): handles, frame and thumbnails. */
import { StyleSheet } from 'react-native';
import { Colors, Elevation, Fonts, FontSize, Radii, Space, TrimLayout } from '../../../theme';

/** Width of the orange start and end handles. */
export const HANDLE = TrimLayout.handleWidth;
const STEP_BUTTON = 40;

/** Layout of the trim filmstrip (TrimStrip). */
export const styles = StyleSheet.create({
  stack: { gap: Space.xxs },
  /** Inset from the sheet edge so handles stay clear of the back-gesture zone. */
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  stripWrap: { flex: 1 },
  frameWindow: { position: 'absolute', top: TrimLayout.lengthLine, bottom: TrimLayout.lengthLine, overflow: 'hidden', borderRadius: Radii.xs },
  strip: { borderRadius: Radii.md, overflow: 'hidden' },
  thumbs: { position: 'absolute', top: 0, bottom: 0, flexDirection: 'row' },
  thumb: { flex: 1, height: '100%' },
  /** The sound track inside the strip, under the pictures (#344). */
  lane: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' },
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
  /** Playhead while held frame by frame: a little wider. */
  playheadHeld: { width: 4 },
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
