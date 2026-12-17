import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useLayerGesture, type LayerDraft } from './useLayerGesture';
import { useTheme } from '../../ThemeContext';
import { FontSize, Fonts, Radii } from '../../theme';
import { ChainButton } from '../ui';
import type { MemeTextBox, MemeTextItem } from '../../types';
import { hasContent, isRatioLocked, type TextBoxHandle } from './memeTextMath';
import type { SnapLines } from './snapMath';
import { isLine, lineGrabSpots, lineWidthPx } from '../EditorScreen/text/lineMath';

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
  draft: LayerDraft;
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

/** Touch area, frame and handles of one layer (drawn by TextContent); a line is grabbed along its stroke. */
export const DraggableText: React.FC<DraggableTextProps> = ({
  item,
  draft,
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
  const { box } = item;
  const handle = (kind: TextBoxHandle, handleStyle: object, label: string) => (
    <View key={kind} accessibilityLabel={label} style={handleStyle} />
  );

  const empty = !hasContent(item);
  const line = isLine(item) ? item : null;
  // An unselected line leaves the empty parts of its box to the layers and picture below.
  const grab = line && !selected ? Math.max(GRAB, lineWidthPx(line, cropW, cropH)) : 0;
  const spots = line && !selected ? lineGrabSpots(line, box.w * cropW, box.h * cropH, GRAB_STEP) : null;
  const locked = isRatioLocked(item);
  const side = { backgroundColor: colors.accentOn, borderColor: colors.accent };

  const hit = (x: number, y: number): TextBoxHandle | 'body' | 'chain' | null => {
    'worklet';
    const w = box.w * cropW;
    const h = box.h * cropH;
    const near = (a: number, b: number) => Math.hypot(x - a, y - b) <= CORNER;
    if (selected && !item.pinned) {
      if (!empty && near(0, 0)) return 'chain';
      if (near(w, h)) return 'corner';
      if (!locked) {
        if (near(0, h / 2)) return 'left';
        if (near(w, h / 2)) return 'right';
        if (near(w / 2, 0)) return 'top';
        if (near(w / 2, h)) return 'bottom';
      }
    }
    if (spots && !spots.some((p) => Math.hypot(x - p.x, y - p.y) <= grab / 2)) return null;
    return 'body';
  };
  const gesture = useLayerGesture({ id: item.id, box, cropW, cropH, others, draft, pinned: !!item.pinned, selected, locked, hit,
    onSelect, onEdit, onChange, onGuides, onTouch });
  const position = useAnimatedStyle(() => {
    const live = draft.get();
    const b = live?.id === item.id ? live.box : box;
    return {
      left: (b.x - b.w / 2) * cropW,
      top: (b.y - b.h / 2) * cropH,
      width: b.w * cropW,
      height: b.h * cropH,
      transform: [{ rotate: `${b.r ?? 0}deg` }],
    };
  });

  return (
    <GestureDetector gesture={gesture}>
    <Animated.View
      pointerEvents={spots ? 'box-none' : 'auto'}
      style={[styles.box, { borderColor: selected ? colors.accent : 'transparent' }, position]}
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
    </Animated.View>
    </GestureDetector>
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
