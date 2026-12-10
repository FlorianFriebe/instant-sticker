/**
 * "Auf ein Pack ziehen" (D2): after "Sortieren" this dark tray takes the action bar's place (same
 * width and shape); "Fertig" brings the action bar back.
 * "+ Neu" and every other pack as small mosaics; drop stickers on one (or tap it) to move them.
 * The handle on its top edge sets 1, 2 or 3 rows (snaps past half a row, a flick = one step);
 * in every size the packs page sideways, dots show the page and the next page peeks in.
 */
import { useEffect, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, View, type LayoutChangeEvent, type ScrollViewInstance } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { Plus } from '../../icons';
import { haptic, measureRect, PressableScale, type ViewHandle } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { Text } from '../ui/Text';
import { snapTrayRows, type MoveTarget, type TrayLayout, trayPages } from './packMoveMath';

export const TRAY_CELL_W = 60;
export const TRAY_CELL_H = 76;
const MOSAIC = 44;
/** How far the next page shows at the right edge. */
const PEEK = 24;

interface MoveTrayProps {
  targets: MoveTarget[];
  rows: number;
  onRows: (rows: number) => void;
  /** Slot under the dragged sticker (0 = "+ Neu"), highlighted orange. */
  hover: number | null;
  onPressSlot: (slot: number) => void;
  /** Where the slots are on screen, for the drop hit test. */
  onLayoutInfo: (layout: TrayLayout) => void;
  /** Page to show (auto-paging while a sticker hovers at the edge). */
  page: number;
  onPage: (page: number) => void;
  /** "Fertig": closes the tray, back to the action bar. */
  onClose: () => void;
}

export function MoveTray({ targets, rows, onRows, hover, onPressSlot, onLayoutInfo, page, onPage, onClose }: MoveTrayProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [handleOn, setHandleOn] = useState(false);
  const pagesRef = useRef<ViewHandle>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollX = useRef(0);
  const cols = Math.max(1, Math.floor((width - PEEK) / TRAY_CELL_W));
  const pages = trayPages(targets.length, cols, rows);
  const pageWidth = pages > 1 ? cols * TRAY_CELL_W : width;
  const perPage = cols * rows;

  const report = () => {
    measureRect(pagesRef.current, (r) => {
      if (r)
        onLayoutInfo({ left: r.x, top: r.y, pageWidth, cellWidth: TRAY_CELL_W, cellHeight: TRAY_CELL_H, cols, rows, scrollX: scrollX.current });
    });
  };
  const onLayout = (e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width);
    report();
  };
  // Auto-paging (or a new size) scrolls to the requested page.
  const shown = useRef(page);
  useEffect(() => {
    if (shown.current === page) return;
    shown.current = page;
    scrollX.current = page * pageWidth;
    scrollRef.current?.scrollTo({ x: page * pageWidth, animated: true });
  }, [page, pageWidth]);

  const finishHandle = (dy: number, vy: number) => {
    setHandleOn(false);
    const next = snapTrayRows(rows, dy, TRAY_CELL_H, vy, Motion.swipeCommitVelocity);
    if (next !== rows) {
      haptic('snap');
      onRows(next);
    }
  };
  const handle = usePanGesture({
    activeOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    onActivate: () => {
      'worklet';
      scheduleOnRN(setHandleOn, true);
    },
    onDeactivate: (e) => {
      'worklet';
      scheduleOnRN(finishHandle, e.translationY, e.velocityY);
    },
  });

  const slot = (i: number) => {
    const target = i === 0 ? null : targets[i - 1];
    if (i > 0 && !target) return <View key={i} style={styles.cell} />;
    const on = hover === i;
    const ok = target ? target.ok : true;
    const stickers = target ? target.pack.stickers.filter((s) => !s.isPlaceholder).slice(0, 4) : [];
    return (
      <PressableScale
        key={i}
        onPress={() => onPressSlot(i)}
        disabled={!ok}
        accessibilityRole="button"
        accessibilityLabel={target ? `In „${target.pack.name}“ verschieben` : 'In ein neues Pack verschieben'}
        style={[styles.cell, !ok && styles.off]}
      >
        <View
          style={[
            styles.mosaic,
            target ? { backgroundColor: colors.card } : [styles.newTile, { borderColor: colors.handle }],
            on && { borderColor: colors.accent, borderWidth: 2, borderStyle: 'solid' },
          ]}
        >
          {target ? (
            [0, 1, 2, 3].map((k) => (
              <View key={k} style={[styles.mini, { backgroundColor: colors.segment }]}>
                {stickers[k] ? <Image source={{ uri: stickers[k]!.fileUri }} style={styles.miniImg} /> : null}
              </View>
            ))
          ) : (
            <Plus size={20} color={Brand.white} weight="bold" />
          )}
        </View>
        <Text style={[styles.cellLabel, { color: Brand.white }]} numberOfLines={1}>
          {target ? target.pack.name : 'Neu'}
        </Text>
      </PressableScale>
    );
  };

  return (
    <View style={[styles.tray, { backgroundColor: colors.nav }]}>
      <GestureDetector gesture={handle}>
        <View style={styles.handleArea} accessibilityLabel="Leiste größer oder kleiner ziehen">
          <View style={[styles.handle, { backgroundColor: handleOn ? colors.accent : colors.textSecondary }]} />
        </View>
      </GestureDetector>
      <View style={styles.titleRow}>
        <Text style={[styles.title, { color: Brand.white }]}>Auf ein Pack ziehen</Text>
        <PressableScale onPress={onClose} hitSlop={Space.sm} accessibilityRole="button" accessibilityLabel="Fertig">
          <Text style={[styles.done, { color: colors.accent }]}>Fertig</Text>
        </PressableScale>
      </View>
      <View ref={pagesRef} onLayout={onLayout} collapsable={false}>
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={pageWidth}
          decelerationRate="fast"
          scrollEventThrottle={32}
          onScroll={(e) => {
            scrollX.current = e.nativeEvent.contentOffset.x;
          }}
          onMomentumScrollEnd={(e) => {
            const p = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, pageWidth));
            shown.current = p;
            onPage(p);
            report();
          }}
        >
          {Array.from({ length: pages }, (_, p) => (
            <View key={p} style={[styles.page, { width: pageWidth }]}>
              {Array.from({ length: rows }, (_, r) => (
                <View key={r} style={styles.row}>
                  {Array.from({ length: cols }, (_, c) => slot(p * perPage + r * cols + c))}
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      </View>
      {pages > 1 ? (
        <View style={styles.dots}>
          {Array.from({ length: pages }, (_, p) => (
            <View key={p} style={[styles.dot, { backgroundColor: p === page ? Brand.white : colors.textSecondary }]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tray: { borderRadius: Radii.sheet, paddingHorizontal: Space.md, paddingBottom: Space.sm, overflow: 'hidden', elevation: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Space.xs },
  handleArea: { alignItems: 'center', paddingVertical: Space.sm },
  handle: { width: 36, height: 4, borderRadius: Radii.pill },
  title: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  done: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  page: { flexDirection: 'column' },
  row: { flexDirection: 'row' },
  cell: { width: TRAY_CELL_W, height: TRAY_CELL_H, alignItems: 'center', gap: Space.xxs },
  off: { opacity: 0.35 },
  mosaic: {
    width: MOSAIC,
    height: MOSAIC,
    borderRadius: Radii.md,
    padding: Space.xxs,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.xxs,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  newTile: { borderStyle: 'dashed' },
  mini: { width: (MOSAIC - 12) / 2, height: (MOSAIC - 12) / 2, borderRadius: Radii.xs, overflow: 'hidden' },
  miniImg: { width: '100%', height: '100%' },
  cellLabel: { fontFamily: Fonts.medium, fontSize: FontSize.xs, maxWidth: TRAY_CELL_W - 4 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: Space.xs, paddingTop: Space.xs },
  dot: { width: 6, height: 6, borderRadius: Radii.pill },
});
