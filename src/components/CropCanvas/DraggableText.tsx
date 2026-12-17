import React, { useRef } from 'react';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { haptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { FontSize, Fonts, Radii } from '../../theme';
import { ChainButton } from '../ui';
import type { MemeTextBox, MemeTextItem } from '../../types';
import {
  hasContent,
  isRatioLocked,
  moveTextBox,
  pinchTextBox,
  resizeRotatedTextBox,
  scaleTextBoxByCorner,
  snapAngle,
  type TextBoxHandle,
} from './memeTextMath';
import { snapMove, type SnapLines } from './snapMath';
import { isLine, lineGrabSpots, lineWidthPx } from '../EditorScreen/text/lineMath';

const DOUBLE_TAP_MS = 300;
/** Movement (dp) below which a touch counts as a tap. */
const TAP_SLOP = 6;
const CORNER = 26;
const SIDE_LONG = 24;
const SIDE_SHORT = 8;
const CHAIN = 30;
/** A line that is not selected is grabbed only near its stroke (#309): spots this big, this far apart. */
const GRAB = 28;
const GRAB_STEP = 14;

export /** Help lines while a text is moved or turned: caught edges or middles, snapped angle (centre in crop fractions). */
interface Guides extends SnapLines {
  angle: { deg: number; x: number; y: number } | null;
}

interface DraggableTextProps {
  item: MemeTextItem;
  cropW: number;
  cropH: number;
  /** Boxes of the other elements: a moved text catches on their edges and middles. */
  others: MemeTextBox[];
  selected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onChange: (box: MemeTextBox) => void;
  /** Chain at the top left: closed = even scaling only, open = side handles stretch. */
  onToggleLock: () => void;
  onGuides: (guides: Guides | null) => void;
  /** A finger is on this text (true) or was lifted (false): the effect preview pauses meanwhile. */
  onTouch: (touching: boolean) => void;
}

interface DragStart {
  box: MemeTextBox;
  pageX: number;
  pageY: number;
  moved: boolean;
}

interface PinchStart {
  box: MemeTextBox;
  dist: number;
  angle: number;
  midX: number;
  midY: number;
}

function twoFingers(e: GestureResponderEvent) {
  const t = e.nativeEvent.touches;
  const a = t?.[0];
  const b = t?.[1];
  if (!a || !b) return null;
  return {
    dist: Math.max(1, Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY)),
    angle: (Math.atan2(b.pageY - a.pageY, b.pageX - a.pageX) * 180) / Math.PI,
    midX: (a.pageX + b.pageX) / 2,
    midY: (a.pageY + b.pageY) / 2,
  };
}

/** Touch area, frame and handles of one layer (drawn by TextContent); a line is grabbed along its stroke. */
export const DraggableText: React.FC<DraggableTextProps> = ({
  item,
  cropW,
  cropH,
  others,
  selected,
  onSelect,
  onEdit,
  onChange,
  onToggleLock,
  onGuides,
  onTouch,
}) => {
  const { colors } = useTheme();
  const drag = useRef<DragStart | null>(null);
  const snapKey = useRef('');
  const pinched = useRef(false);
  const pinch = useRef<PinchStart | null>(null);
  const lastTap = useRef(0);
  // Handlers are recreated on every render, so `box` is always the current one.
  const { box } = item;

  const begin = (e: GestureResponderEvent) => {
    onTouch(true);
    drag.current = { box: box, pageX: e.nativeEvent.pageX, pageY: e.nativeEvent.pageY, moved: false };
  };
  const delta = (e: GestureResponderEvent) => {
    const s = drag.current;
    if (!s) return null;
    const dx = e.nativeEvent.pageX - s.pageX;
    const dy = e.nativeEvent.pageY - s.pageY;
    if (Math.abs(dx) > TAP_SLOP || Math.abs(dy) > TAP_SLOP) s.moved = true;
    return { s, dx, dy };
  };
  const end = () => {
    onTouch(false);
    drag.current = null;
    pinch.current = null;
    pinched.current = false;
    snapKey.current = '';
    onGuides(null);
  };

  /** One finger catches on picture and other elements; two fingers only snap the angle. Lines + snap haptic. */
  const commit = (next: MemeTextBox, turning: boolean) => {
    const c = turning ? { box: next, lines: { x: [], y: [] } } : snapMove(next, others, cropW, cropH);
    let out = c.box;
    let angle: Guides['angle'] = null;
    if (turning) {
      const a = snapAngle(next.r ?? 0);
      out = { ...out, r: a.angle };
      if (a.snapped) angle = { deg: a.angle, x: out.x, y: out.y };
    }
    const { x, y } = c.lines;
    const any = x.length > 0 || y.length > 0 || angle !== null;
    const key = `${x.join()}|${y.join()}|${angle?.deg ?? ''}`;
    if (key !== snapKey.current) {
      if (any) haptic('snap');
      snapKey.current = key;
    }
    onGuides(any ? { x, y, angle } : null);
    onChange(out);
  };

  const onBodyMove = (e: GestureResponderEvent) => {
    // "Sperren": taps still select and open it, but it stays where it is.
    if (item.pinned) return;
    const two = twoFingers(e);
    if (two) {
      if (!pinch.current) {
        pinch.current = { box: box, ...two };
        if (drag.current) drag.current.moved = true;
        return;
      }
      const p = pinch.current;
      const scaled = pinchTextBox(p.box, two.dist / p.dist, two.midX - p.midX, two.midY - p.midY, cropW, cropH);
      commit({ ...scaled, r: (p.box.r ?? 0) + two.angle - p.angle }, true);
      return;
    }
    if (pinch.current) {
      // Back to one finger: continue moving from here without a jump.
      pinch.current = null;
      begin(e);
      if (drag.current) drag.current.moved = true;
      return;
    }
    const d = delta(e);
    if (d && d.s.moved) commit(moveTextBox(d.s.box, d.dx, d.dy, cropW, cropH), false);
  };

  const handle = (kind: TextBoxHandle, handleStyle: object, label: string) => (
    <View
      key={kind}
      accessibilityLabel={label}
      hitSlop={14}
      onStartShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={begin}
      onResponderMove={(e) => {
        // A second finger turns a handle drag into the two-finger gesture for the rest of the touch.
        if (pinched.current || twoFingers(e)) {
          pinched.current = true;
          onBodyMove(e);
          return;
        }
        const d = delta(e);
        if (!d) return;
        onChange(
          kind === 'corner' && locked
            ? scaleTextBoxByCorner(d.s.box, d.dx, d.dy, cropW, cropH)
            : resizeRotatedTextBox(d.s.box, kind, d.dx, d.dy, cropW, cropH)
        );
      }}
      onResponderRelease={end}
      onResponderTerminate={end}
      style={handleStyle}
    />
  );

  const empty = !hasContent(item);
  const line = isLine(item) ? item : null;
  // An unselected line leaves the empty parts of its box to the layers and picture below.
  const grab = line && !selected ? Math.max(GRAB, lineWidthPx(line, cropW, cropH)) : 0;
  const spots = line && !selected ? lineGrabSpots(line, box.w * cropW, box.h * cropH, GRAB_STEP) : null;
  const locked = isRatioLocked(item);
  const side = { backgroundColor: colors.accentOn, borderColor: colors.accent };

  return (
    <View
      pointerEvents={spots ? 'box-none' : 'auto'}
      onStartShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        begin(e);
        if (!selected) {
          onSelect();
        }
      }}
      onResponderMove={onBodyMove}
      onResponderRelease={() => {
        const tapped = drag.current !== null && !drag.current.moved && !pinch.current;
        end();
        if (!tapped) return;
        const now = Date.now();
        if (now - lastTap.current < DOUBLE_TAP_MS) onEdit();
        lastTap.current = now;
      }}
      onResponderTerminate={end}
      style={[
        styles.box,
        {
          left: (box.x - box.w / 2) * cropW,
          top: (box.y - box.h / 2) * cropH,
          width: box.w * cropW,
          height: box.h * cropH,
          transform: [{ rotate: `${box.r ?? 0}deg` }],
          borderColor: selected ? colors.accent : 'transparent',
        },
      ]}
    >
      {spots?.map((p, i) => (
        <View
          key={i}
          style={[styles.spot, { left: p.x - grab / 2, top: p.y - grab / 2, width: grab, height: grab, borderRadius: grab / 2 }]}
        />
      ))}
      {empty ? (
        <View pointerEvents="none" style={styles.center}>
          <Text style={[styles.placeholder, { color: colors.accentOn }]}>Text</Text>
        </View>
      ) : null}
      {selected && !item.pinned ? (
        <>
          {/* Chain closed: only the corner, which scales evenly. Open: the sides pull width or height. */}
          {locked ? null : (
            <>
              {handle('left', [styles.sideV, styles.left, side], 'Breite links ändern')}
              {handle('right', [styles.sideV, styles.right, side], 'Breite rechts ändern')}
              {handle('top', [styles.sideH, styles.top, side], 'Höhe oben ändern')}
              {handle('bottom', [styles.sideH, styles.bottom, side], 'Höhe unten ändern')}
            </>
          )}
          {handle(
            'corner',
            [styles.corner, { backgroundColor: colors.accent, borderColor: colors.accentOn }],
            locked ? 'Größe ändern' : 'Breite und Höhe ändern'
          )}
          {empty ? null : <ChainButton locked={locked} onToggle={onToggleLock} size={CHAIN} style={styles.chain} />}
        </>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    position: 'absolute',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: Radii.sm,
  },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  placeholder: { fontFamily: Fonts.semibold, fontSize: FontSize.xl, opacity: 0.7 },
  sideV: {
    position: 'absolute',
    top: '50%',
    marginTop: -SIDE_LONG / 2,
    width: SIDE_SHORT,
    height: SIDE_LONG,
    borderRadius: SIDE_SHORT / 2,
    borderWidth: 2,
  },
  sideH: {
    position: 'absolute',
    left: '50%',
    marginLeft: -SIDE_LONG / 2,
    width: SIDE_LONG,
    height: SIDE_SHORT,
    borderRadius: SIDE_SHORT / 2,
    borderWidth: 2,
  },
  left: { left: -SIDE_SHORT / 2 - 1 },
  right: { right: -SIDE_SHORT / 2 - 1 },
  top: { top: -SIDE_SHORT / 2 - 1 },
  bottom: { bottom: -SIDE_SHORT / 2 - 1 },
  corner: {
    position: 'absolute',
    right: -CORNER / 2,
    bottom: -CORNER / 2,
    width: CORNER,
    height: CORNER,
    borderRadius: CORNER / 2,
    borderWidth: 2,
  },
  chain: { position: 'absolute', left: -CHAIN / 2, top: -CHAIN / 2 },
  spot: { position: 'absolute' },
});
