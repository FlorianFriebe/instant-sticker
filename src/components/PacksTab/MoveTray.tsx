/**
 * "Auf ein Pack ziehen" (D2): after "Sortieren" this dark tray takes the action bar's place (same
 * width and shape); "Fertig" brings the action bar back.
 * "+ Neu" and every other pack as small mosaics; drop stickers on one (or tap it) to move them.
 * When more packs exist than fit in one row, the top handle smoothly pulls the bar taller/shorter
 * up to the needed rows (max 3) and reflows the packs live; otherwise the handle is hidden.
 */
import { useEffect, useRef, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type ScrollViewInstance,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Plus } from '../../icons';
import { haptic, listLayout, measureRect, PressableScale, rubberBand, type ViewHandle } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { WIDE_WINDOW } from '../CreateTab/galleryLayout';
import { Button } from '../ui/Button';
import { Text } from '../ui/Text';
import {
  liveTrayRows,
  maxTrayRows,
  snapTrayRows,
  trayMetrics,
  trayPages,
  type MoveTarget,
  type TrayLayout,
} from './packMoveMath';
import { stickerStillUri } from './stickerUri';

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
  /** "Fertig": closes the tray and exits selection mode. */
  onClose: () => void;
}

export function MoveTray({
  targets,
  rows,
  onRows,
  hover,
  onPressSlot,
  onLayoutInfo,
  page,
  onPage,
  onClose,
}: MoveTrayProps) {
  const { colors } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const wide = windowWidth >= WIDE_WINDOW;
  const metrics = trayMetrics(wide);
  const [width, setWidth] = useState(0);
  const [handleOn, setHandleOn] = useState(false);
  const [draggingRows, setDraggingRows] = useState<number | null>(null);
  const pagesRef = useRef<ViewHandle>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollX = useRef(0);

  // Full width when everything fits on one page; reserve a peek strip only when paging sideways.
  const fullCols = Math.max(1, Math.floor(width / metrics.cellWidth));
  const peekCols = Math.max(1, Math.floor((width - metrics.peek) / metrics.cellWidth));
  const maxRowsFull = maxTrayRows(targets.length, fullCols);
  const baseRows = Math.min(rows, maxRowsFull);
  const shownRows = draggingRows ?? baseRows;
  const fitsOnePage = targets.length + 1 <= fullCols * shownRows;
  const cols = fitsOnePage ? fullCols : peekCols;
  const maxRows = fitsOnePage ? maxRowsFull : maxTrayRows(targets.length, peekCols);
  const canResize = maxRowsFull > 1;
  const effectiveRows = Math.min(shownRows, maxRows);
  const pages = trayPages(targets.length, cols, effectiveRows);
  const pageWidth = pages > 1 ? cols * metrics.cellWidth : width;
  const perPage = cols * effectiveRows;
  const clampedPage = Math.min(page, Math.max(0, pages - 1));

  const liveHeight = useSharedValue(effectiveRows * metrics.cellHeight);
  const startHeight = useSharedValue(effectiveRows * metrics.cellHeight);
  const lastLiveRows = useSharedValue(effectiveRows);

  const report = () => {
    measureRect(pagesRef.current, (r) => {
      if (r) {
        onLayoutInfo({
          left: r.x,
          top: r.y,
          pageWidth,
          cellWidth: metrics.cellWidth,
          cellHeight: metrics.cellHeight,
          cols,
          rows: effectiveRows,
          scrollX: scrollX.current,
        });
      }
    });
  };
  const onLayout = (e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width);
    report();
  };

  useEffect(() => {
    if (draggingRows !== null) return;
    liveHeight.set(withSpring(effectiveRows * metrics.cellHeight, Motion.snap));
    report();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- report reads live refs and layout values
  }, [effectiveRows, metrics.cellHeight, draggingRows, width]);

  const shown = useRef(clampedPage);
  useEffect(() => {
    if (clampedPage !== page) onPage(clampedPage);
    if (shown.current === clampedPage) return;
    shown.current = clampedPage;
    scrollX.current = clampedPage * pageWidth;
    scrollRef.current?.scrollTo({ x: clampedPage * pageWidth, animated: true });
  }, [clampedPage, page, pageWidth, onPage]);

  const onLiveRowsChange = (next: number) => {
    haptic('tick');
    setDraggingRows(next);
  };
  const finishHandle = (dy: number, vy: number) => {
    setHandleOn(false);
    setDraggingRows(null);
    const next = snapTrayRows(baseRows, dy, metrics.cellHeight, vy, Motion.swipeCommitVelocity, maxRows);
    liveHeight.set(withSpring(next * metrics.cellHeight, Motion.snap));
    if (next !== baseRows) {
      haptic('snap');
      onRows(next);
    }
  };

  const handle = usePanGesture({
    enabled: canResize,
    activeOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    onActivate: () => {
      'worklet';
      startHeight.set(liveHeight.get());
      lastLiveRows.set(effectiveRows);
      scheduleOnRN(setHandleOn, true);
    },
    onUpdate: (e) => {
      'worklet';
      const minH = metrics.cellHeight;
      const maxH = maxRows * metrics.cellHeight;
      const raw = startHeight.get() - e.translationY;
      const h = rubberBand(raw, minH, maxH, metrics.cellHeight * 0.55, Motion.rubberBand);
      liveHeight.set(h);
      const next = liveTrayRows(h, metrics.cellHeight, maxRows);
      if (next !== lastLiveRows.get()) {
        lastLiveRows.set(next);
        scheduleOnRN(onLiveRowsChange, next);
      }
    },
    onDeactivate: (e) => {
      'worklet';
      scheduleOnRN(finishHandle, e.translationY, e.velocityY);
    },
  });

  const pagesBoxStyle = useAnimatedStyle(() => ({ height: liveHeight.get() }));
  const miniSide = (metrics.mosaic - 12) / 2;

  const slot = (i: number) => {
    const target = i === 0 ? null : targets[i - 1];
    const cellStyle = { width: metrics.cellWidth, height: metrics.cellHeight };
    if (i > 0 && !target) return <View key={`empty-${i}`} style={[styles.cell, cellStyle]} />;
    const on = hover === i;
    const ok = target ? target.ok : true;
    const stickers = target ? target.pack.stickers.filter((s) => !s.isPlaceholder).slice(0, 4) : [];
    const slotKey = target ? target.pack.identifier : 'new';
    const boxSize = { width: metrics.mosaic, height: metrics.mosaic };
    return (
      <Animated.View key={slotKey} layout={listLayout}>
        <PressableScale
          onPress={() => onPressSlot(i)}
          disabled={!ok}
          accessibilityRole="button"
          accessibilityLabel={target ? `In „${target.pack.name}“ verschieben` : 'In ein neues Pack verschieben'}
          style={[styles.cell, cellStyle, !ok && styles.off]}
        >
          {target ? (
            <View
              style={[
                styles.mosaic,
                boxSize,
                { backgroundColor: colors.card },
                on && { borderColor: colors.accent },
              ]}
            >
              {[0, 1, 2, 3].map((k) => (
                <View
                  key={k}
                  style={[styles.mini, { width: miniSide, height: miniSide, backgroundColor: colors.segment }]}
                >
                  {stickers[k] ? <Image source={{ uri: stickerStillUri(stickers[k]!) }} style={styles.miniImg} /> : null}
                </View>
              ))}
            </View>
          ) : (
            <View
              style={[
                styles.newBox,
                boxSize,
                { borderColor: on ? colors.accent : colors.handle },
                on && styles.newBoxActive,
              ]}
            >
              <Plus size={wide ? 24 : 20} color={Brand.white} weight="bold" />
            </View>
          )}
          <Text
            style={[
              styles.cellLabel,
              wide && styles.cellLabelWide,
              { color: Brand.white, maxWidth: metrics.cellWidth - Space.xs },
            ]}
            numberOfLines={1}
          >
            {target ? target.pack.name : 'Neu'}
          </Text>
        </PressableScale>
      </Animated.View>
    );
  };

  return (
    <View style={[styles.tray, wide && styles.trayWide, { backgroundColor: colors.nav }]}>
      {canResize ? (
        <GestureDetector gesture={handle}>
          <View style={styles.handleArea} accessibilityLabel="Leiste größer oder kleiner ziehen">
            <View style={[styles.handle, { backgroundColor: handleOn ? colors.accent : colors.textSecondary }]} />
          </View>
        </GestureDetector>
      ) : (
        <View style={styles.topPad} />
      )}
      <Text style={[styles.hint, wide && styles.hintWide, { color: colors.navText }]}>
        Sticker im Pack ziehen oder auf ein Ziel-Pack legen
      </Text>
      <Animated.View ref={pagesRef} onLayout={onLayout} collapsable={false} style={[styles.pagesClip, pagesBoxStyle]}>
        {pages === 1 ? (
          <View style={styles.wrapGrid}>
            {Array.from({ length: targets.length + 1 }, (_, i) => slot(i))}
          </View>
        ) : (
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
                {Array.from({ length: effectiveRows }, (_, r) => (
                  <View key={r} style={styles.row}>
                    {Array.from({ length: cols }, (_, c) => slot(p * perPage + r * cols + c))}
                  </View>
                ))}
              </View>
            ))}
          </ScrollView>
        )}
      </Animated.View>
      {pages > 1 ? (
        <View style={styles.dots}>
          {Array.from({ length: pages }, (_, p) => (
            <View
              key={p}
              style={[styles.dot, { backgroundColor: p === clampedPage ? Brand.white : colors.textSecondary }]}
            />
          ))}
        </View>
      ) : null}
      <View style={styles.footer}>
        <Button label="Fertig" onPress={onClose} height={40} variant="primary" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tray: {
    borderRadius: Radii.sheet,
    paddingHorizontal: Space.md,
    paddingBottom: Space.md,
    overflow: 'hidden',
    elevation: 8,
  },
  trayWide: { paddingHorizontal: Space.lg, paddingBottom: Space.lg },
  topPad: { height: Space.md },
  handleArea: { alignItems: 'center', paddingVertical: Space.sm },
  handle: { width: 40, height: 4, borderRadius: Radii.pill },
  hint: { fontFamily: Fonts.semibold, fontSize: FontSize.body, marginBottom: Space.sm },
  hintWide: { fontSize: FontSize.md, marginBottom: Space.md },
  pagesClip: { overflow: 'hidden' },
  wrapGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  page: { flexDirection: 'column' },
  row: { flexDirection: 'row' },
  cell: { alignItems: 'center', gap: Space.xs },
  off: { opacity: 0.35 },
  mosaic: {
    borderRadius: Radii.md,
    padding: Space.xxs,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.xxs,
    alignContent: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  newBox: {
    borderRadius: Radii.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newBoxActive: { borderStyle: 'solid' },
  mini: { borderRadius: Radii.xs, overflow: 'hidden' },
  miniImg: { width: '100%', height: '100%' },
  cellLabel: { fontFamily: Fonts.medium, fontSize: FontSize.xs },
  cellLabelWide: { fontSize: FontSize.sm },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: Space.xs, paddingTop: Space.xs },
  dot: { width: 6, height: 6, borderRadius: Radii.pill },
  footer: { paddingTop: Space.sm },
});
