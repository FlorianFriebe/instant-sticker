import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '../ui/Text';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useLayerGesture, type LayerDraft } from './useLayerGesture';
import { useTheme } from '../../ThemeContext';
import { Brand, FontSize, Fonts, HandleSize, Radii, Space, withAlpha } from '../../theme';
import { ChainButton } from '../ui';
import type { MemeTextBox, MemeTextItem } from '../../types';
import { hasContent, isRatioLocked, layerHandleHit, type TextBoxHandle } from './memeTextMath';
import type { SnapLines } from './snapMath';
import { isLine, lineGrabSpots, lineWidthPx } from '../EditorScreen/text/lineMath';

const CORNER = 26;
const SIDE_LONG = HandleSize.layerPillLength;
const SIDE_SHORT = HandleSize.layerPillThickness;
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
  cropLeft: number;
  cropTop: number;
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
  cropLeft,
  cropTop,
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

  const empty = !hasContent(item);
  const line = isLine(item) ? item : null;
  // An unselected line leaves the empty parts of its box to the layers and picture below.
  const grab = line && !selected ? Math.max(GRAB, lineWidthPx(line, cropW, cropH)) : 0;
  const spots = line && !selected ? lineGrabSpots(line, box.w * cropW, box.h * cropH, GRAB_STEP) : null;
  const locked = isRatioLocked(item);
  const side = { backgroundColor: Brand.white, borderColor: colors.accentOnMedia };

  const pad = selected && !item.pinned ? HandleSize.target / 2 : 0;
  const hit = (rawX: number, rawY: number): TextBoxHandle | 'body' | 'chain' | null => {
    'worklet';
    const x = rawX - pad;
    const y = rawY - pad;
    const w = box.w * cropW;
    const h = box.h * cropH;
    if (selected && !item.pinned) {
      const handle = layerHandleHit(x, y, w, h, locked, !empty, CORNER, HandleSize.target);
      if (handle) return handle;
    }
    if (spots && !spots.some((p) => Math.hypot(x - p.x, y - p.y) <= grab / 2)) return null;
    return x >= 0 && x <= w && y >= 0 && y <= h ? 'body' : null;
  };
  const { gesture, activeHandle } = useLayerGesture({ id: item.id, box, cropW, cropH, others, draft, pinned: !!item.pinned, selected, locked, hit,
    onSelect, onEdit, onChange, onGuides, onTouch });
  const handle = (kind: TextBoxHandle, handleStyle: StyleProp<ViewStyle>, label: string) => (
    <ResizeHandle key={kind} kind={kind} active={activeHandle} style={handleStyle} label={label} />
  );
  const position = useAnimatedStyle(() => {
    const live = draft.get();
    const b = live?.id === item.id ? live.box : box;
    return {
      left: cropLeft + (b.x - b.w / 2) * cropW - pad,
      top: cropTop + (b.y - b.h / 2) * cropH - pad,
      width: b.w * cropW + 2 * pad,
      height: b.h * cropH + 2 * pad,
      transform: [{ rotate: `${b.r ?? 0}deg` }],
    };
  });

  return (
    <GestureDetector gesture={gesture}>
    <Animated.View
      pointerEvents={spots ? 'box-none' : 'auto'}
      style={[styles.outer, position]}
    >
      <View pointerEvents="box-none" style={[styles.box, { top: pad, left: pad, right: pad, bottom: pad, borderColor: selected ? colors.accentOnMedia : 'transparent' }]}>
      {spots?.map((p, i) => (
        <View
          key={i}
          style={[styles.spot, { left: p.x - grab / 2, top: p.y - grab / 2, width: grab, height: grab, borderRadius: grab / 2 }]}
        />
      ))}
      {empty ? (
        <View pointerEvents="none" style={styles.center}>
          <Text style={[styles.placeholder, { color: Brand.white }]}>Text</Text>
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
            [styles.corner, { backgroundColor: colors.accentOnMedia, borderColor: Brand.white }],
            locked ? 'Größe ändern' : 'Breite und Höhe ändern'
          )}
          {empty ? null : <ChainButton locked={locked} onToggle={onToggleLock} size={CHAIN} style={styles.chain} />}
        </>
      ) : null}
      </View>
    </Animated.View>
    </GestureDetector>
  );
};

function ResizeHandle({ kind, active, style, label }: {
  kind: TextBoxHandle; active: SharedValue<TextBoxHandle | null>; style: StyleProp<ViewStyle>; label: string;
}) {
  const { colors } = useTheme();
  const held = `0px 0px 0px ${Space.xs}px ${withAlpha(colors.accentOnMedia, 0.35)}`;
  const ring = useAnimatedStyle(() => ({
    boxShadow: active.get() === kind ? held : undefined,
  }));
  return <Animated.View pointerEvents="none" accessibilityLabel={label} style={[style, ring]} />;
}

const styles = StyleSheet.create({
  outer: { position: 'absolute' },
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
