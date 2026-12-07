import { useEffect, useMemo, useRef, useState } from 'react';
import type { GestureResponderEvent, LayoutChangeEvent } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import type { AspectLock, LoadedMedia, NormalizedCrop } from '../../types';
import {
  type Box,
  type DragMode,
  type ViewTransform,
  MAX_VIEW_ZOOM,
  clamp,
  clampViewPan,
  fitViewToCrop,
  detectDragMode,
  dragCrop,
  getTargetPixelRatio,
} from './cropMath';
import { useTapTracker } from './useTapTracker';

interface UseCropGesturesArgs {
  media: LoadedMedia;
  crop: NormalizedCrop;
  aspectLock: AspectLock;
  onCommitCrop: (next: NormalizedCrop) => void;
  /**
   * Outside the crop tab: zoom so the crop fills the canvas and lock the crop
   * (one finger only pans a zoomed view, two fingers still zoom).
   */
  fitToCrop: boolean;
  /** Crop tab: a short tap on the picture, at x/y from 0 to 1 on the media. */
  onTapPoint?: (x: number, y: number) => void;
}

/** Share of the canvas the crop fills after cropping. */
const FIT_FILL = 0.9;
const FIT_MS = 280;

/**
 * Layout, viewport zoom/pan and touch handling of the crop canvas.
 * 1 finger moves/resizes the crop (or pans when zoomed), 2 fingers zoom.
 * The crop is kept as a local draft while dragging and committed on release.
 */
export function useCropGestures({
  media,
  crop,
  aspectLock,
  onCommitCrop,
  fitToCrop,
  onTapPoint,
}: UseCropGesturesArgs) {
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [draftCrop, setDraftCrop] = useState<NormalizedCrop | null>(null);
  const activeCrop = draftCrop ?? crop;
  const draftRef = useRef<NormalizedCrop | null>(null);

  // Viewport zoom (1x..5x) & pan so tiny cutouts can be zoomed in effortlessly!
  const [viewTf, setViewTf] = useState<ViewTransform>({
    zoom: 1,
    panX: 0,
    panY: 0,
  });
  const viewTfRef = useRef<ViewTransform>({ zoom: 1, panX: 0, panY: 0 });

  // Base 1x fitted rectangle of the media inside container
  const baseBox = useMemo<Box>(() => {
    const cw = containerSize.width;
    const ch = containerSize.height;
    if (cw <= 0 || ch <= 0 || media.width <= 0 || media.height <= 0) {
      return { left: 0, top: 0, width: 0, height: 0 };
    }
    const pad = 10;
    const availW = Math.max(40, cw - pad * 2);
    const availH = Math.max(40, ch - pad * 2);
    const scale = Math.min(availW / media.width, availH / media.height);
    const width = media.width * scale;
    const height = media.height * scale;
    return {
      left: (cw - width) / 2,
      top: (ch - height) / 2,
      width,
      height,
    };
  }, [containerSize, media.width, media.height]);

  const clampPan = (zoom: number, panX: number, panY: number): ViewTransform =>
    clampViewPan({ zoom, panX, panY }, baseBox, containerSize);

  // Displayed media rect in container coordinates after viewport zoom + pan
  const imgBox = useMemo<Box>(() => {
    const z = viewTf.zoom;
    const w = baseBox.width * z;
    const h = baseBox.height * z;
    const cx = containerSize.width / 2 + viewTf.panX;
    const cy = containerSize.height / 2 + viewTf.panY;
    return {
      left: cx - w / 2,
      top: cy - h / 2,
      width: w,
      height: h,
    };
  }, [baseBox, containerSize, viewTf]);

  const applyViewTf = (next: ViewTransform) => {
    viewTfRef.current = next;
    setViewTf(next);
  };

  // Zoom directly onto the current crop box so small cutouts fill ~72% of the viewport!
  const zoomToCrop = () => {
    if (baseBox.width <= 0 || baseBox.height <= 0) return;
    const c = draftRef.current ?? crop;
    const cropBaseW = c.width * baseBox.width;
    const cropBaseH = c.height * baseBox.height;
    const targetZ = clamp(
      Math.min(
        (containerSize.width * 0.76) / Math.max(12, cropBaseW),
        (containerSize.height * 0.72) / Math.max(12, cropBaseH)
      ),
      1.2,
      MAX_VIEW_ZOOM
    );
    const cropCenterXNorm = c.x + c.width / 2 - 0.5;
    const cropCenterYNorm = c.y + c.height / 2 - 0.5;
    const panX = -cropCenterXNorm * baseBox.width * targetZ;
    const panY = -cropCenterYNorm * baseBox.height * targetZ;
    applyViewTf(clampPan(targetZ, panX, panY));
  };

  // Leaving the crop tab: glide to a view where the crop fills the canvas
  // (jumps there when the phone's "Animationen entfernen" is on).
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    if (!fitToCrop || baseBox.width <= 0 || baseBox.height <= 0) return;
    const from = viewTfRef.current;
    const to = fitViewToCrop(crop, baseBox, containerSize, FIT_FILL);
    const duration = reduceMotion ? 0 : FIT_MS;
    const startedAt = Date.now();
    let frame = 0;
    const step = () => {
      const t = duration > 0 ? Math.min(1, (Date.now() - startedAt) / duration) : 1;
      const k = 1 - (1 - t) * (1 - t) * (1 - t);
      const next = {
        zoom: from.zoom + (to.zoom - from.zoom) * k,
        panX: from.panX + (to.panX - from.panX) * k,
        panY: from.panY + (to.panY - from.panY) * k,
      };
      viewTfRef.current = next;
      setViewTf(next);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [fitToCrop, crop, baseBox, containerSize, reduceMotion]);

  const resetZoom = () => {
    applyViewTf({ zoom: 1, panX: 0, panY: 0 });
  };

  const tap = useTapTracker();

  const insideImage = (x: number, y: number) =>
    x >= imgBox.left && x <= imgBox.left + imgBox.width && y >= imgBox.top && y <= imgBox.top + imgBox.height;

  const dragRef = useRef<{
    mode: DragMode;
    originPageX: number;
    originPageY: number;
    pinchStartDist: number;
    pinchMidX: number;
    pinchMidY: number;
    startCrop: NormalizedCrop;
    startView: ViewTransform;
  }>({
    mode: 'NONE',
    originPageX: 0,
    originPageY: 0,
    pinchStartDist: 1,
    pinchMidX: 0,
    pinchMidY: 0,
    startCrop: crop,
    startView: { zoom: 1, panX: 0, panY: 0 },
  });

  const normRatio = useMemo(() => {
    const pxRatio = getTargetPixelRatio(aspectLock);
    if (!pxRatio || media.width <= 0 || media.height <= 0) return null;
    return pxRatio * (media.height / media.width);
  }, [aspectLock, media.width, media.height]);

  const detectMode = (touchX: number, touchY: number): DragMode =>
    fitToCrop
      ? viewTfRef.current.zoom > 1.01
        ? 'PAN_VIEW'
        : 'NONE'
      : detectDragMode(
      touchX,
      touchY,
      imgBox,
      draftRef.current ?? crop,
      viewTfRef.current.zoom
    );

  const applyLiveCrop = (next: NormalizedCrop) => {
    draftRef.current = next;
    setDraftCrop(next);
  };

  const beginPinchView = (evt: GestureResponderEvent) => {
    const t = evt.nativeEvent.touches;
    const a = t?.[0];
    const b = t?.[1];
    if (!a || !b) return;
    const dist = Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
    const midX = (a.pageX + b.pageX) / 2;
    const midY = (a.pageY + b.pageY) / 2;
    dragRef.current = {
      mode: 'PINCH_VIEW',
      originPageX: midX,
      originPageY: midY,
      pinchStartDist: Math.max(24, dist),
      pinchMidX: midX,
      pinchMidY: midY,
      startCrop: { ...(draftRef.current ?? crop) },
      startView: { ...viewTfRef.current },
    };
  };

  const onStartShouldSetResponder = (evt: GestureResponderEvent) => {
    const touches = evt.nativeEvent.touches;
    if (touches && touches.length >= 2) return true;
    const { locationX, locationY } = evt.nativeEvent;
    if (onTapPoint && !fitToCrop && insideImage(locationX, locationY)) return true;
    return detectMode(locationX, locationY) !== 'NONE';
  };

  const onResponderGrant = (evt: GestureResponderEvent) => {
    const touches = evt.nativeEvent.touches;
    if (touches && touches.length >= 2) {
      tap.cancel();
      beginPinchView(evt);
      return;
    }
    const { locationX, locationY, pageX, pageY } = evt.nativeEvent;
    const mode = detectMode(locationX, locationY);
    // A short touch on a handle is not a tap on the picture.
    if (mode === 'NONE' || mode === 'MOVE_CROP') tap.start(locationX, locationY, pageX, pageY);
    else tap.cancel();
    dragRef.current = {
      mode,
      originPageX: pageX,
      originPageY: pageY,
      pinchStartDist: 1,
      pinchMidX: pageX,
      pinchMidY: pageY,
      startCrop: { ...(draftRef.current ?? crop) },
      startView: { ...viewTfRef.current },
    };
  };

  const onResponderMove = (evt: GestureResponderEvent) => {
    if (imgBox.width <= 0 || imgBox.height <= 0) return;
    const touches = evt.nativeEvent.touches;

    tap.move(evt.nativeEvent.pageX, evt.nativeEvent.pageY, touches?.length ?? 0);

    // 2-Finger Pinch: zooms INTO the image/video (1x..5x) + pans smoothly!
    if (touches && touches.length >= 2) {
      if (dragRef.current.mode !== 'PINCH_VIEW') {
        beginPinchView(evt);
        return;
      }
      const { pinchStartDist, pinchMidX, pinchMidY, startView } =
        dragRef.current;
      // touches.length >= 2 was checked above.
      const a = touches[0]!;
      const b = touches[1]!;
      const dist = Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
      const midX = (a.pageX + b.pageX) / 2;
      const midY = (a.pageY + b.pageY) / 2;

      const scaleFactor = dist / pinchStartDist;
      const nextZoom = clamp(startView.zoom * scaleFactor, 1, MAX_VIEW_ZOOM);
      const zoomRatio = nextZoom / startView.zoom;

      const nextPanX = startView.panX * zoomRatio + (midX - pinchMidX);
      const nextPanY = startView.panY * zoomRatio + (midY - pinchMidY);
      applyViewTf(clampPan(nextZoom, nextPanX, nextPanY));
      return;
    }

    if (dragRef.current.mode === 'PINCH_VIEW') {
      dragRef.current.mode = 'NONE';
      return;
    }

    const { mode, originPageX, originPageY, startCrop, startView } =
      dragRef.current;
    if (mode === 'NONE') return;

    if (mode === 'PAN_VIEW') {
      const dxPx = evt.nativeEvent.pageX - originPageX;
      const dyPx = evt.nativeEvent.pageY - originPageY;
      applyViewTf(
        clampPan(startView.zoom, startView.panX + dxPx, startView.panY + dyPx)
      );
      return;
    }

    const dx = (evt.nativeEvent.pageX - originPageX) / imgBox.width;
    const dy = (evt.nativeEvent.pageY - originPageY) / imgBox.height;
    applyLiveCrop(dragCrop(mode, startCrop, dx, dy, normRatio));
  };

  const onResponderEnd = () => {
    const at = tap.end();
    if (at && onTapPoint && !fitToCrop && imgBox.width > 0 && imgBox.height > 0) {
      onTapPoint(clamp((at.x - imgBox.left) / imgBox.width, 0, 1), clamp((at.y - imgBox.top) / imgBox.height, 0, 1));
    }
    dragRef.current.mode = 'NONE';
    const committed = draftRef.current;
    draftRef.current = null;
    if (committed) {
      onCommitCrop(committed);
    }
    setDraftCrop(null);
  };

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setContainerSize({ width, height });
  };

  return {
    onLayout,
    imgBox,
    activeCrop,
    viewZoom: viewTf.zoom,
    zoomToCrop,
    resetZoom,
    responderProps: {
      onStartShouldSetResponder,
      onMoveShouldSetResponder: () => true,
      onResponderGrant,
      onResponderMove,
      onResponderRelease: onResponderEnd,
      onResponderTerminate: onResponderEnd,
    },
  };
}
