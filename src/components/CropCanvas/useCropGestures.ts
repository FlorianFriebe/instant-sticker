import { useMemo, useRef, useState } from 'react';
import type { GestureResponderEvent, LayoutChangeEvent } from 'react-native';
import type { AspectLock, CropEdgeLines, LoadedMedia, NormalizedCrop } from '../../types';
import {
  type Box,
  type DragMode,
  type ViewTransform,
  MAX_VIEW_ZOOM,
  clamp,
  clampViewPan,
  detectDragMode,
  dragCrop,
  getTargetPixelRatio,
} from './cropMath';
import { useTapTracker } from './useTapTracker';
import { haptic } from '../../motion';
import { Motion } from '../../theme';
import { isCropHandle, NO_CROP_GUIDES, snapCropEdges, type CropGuides } from './cropMagnetMath';
import { useCropLoupeGesture } from './useCropLoupeGesture';
import { useViewGlide } from './useViewGlide';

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
  /** Text mode: a short tap on an empty canvas deselects the layer. */
  onEmptyTap?: () => void;
  /** "Freistellen": a short tap picks the subject at x/y from 0 to 1; no double tap, the view still zooms and pans. */
  onPick?: (x: number, y: number) => void;
  /** Crop tab: a short tap on the picture, at x/y from 0 to 1 on the media. */
  onTapPoint?: (x: number, y: number) => void;
  cropEdges?: CropEdgeLines | null;
  /** "Zoom" (#301): glide close to the crop (it fills `ZOOM_FILL`), still editable. */
  zoomToCrop?: boolean;
  /** Crop sub-tabs Drehen, Rundung, Kontur (#314): the crop is locked, the view stays where it is. */
  frameLocked?: boolean;
  pinchOnly?: boolean;
}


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
  onEmptyTap,
  onPick,
  cropEdges,
  zoomToCrop = false,
  frameLocked = false,
  pinchOnly = false,
}: UseCropGesturesArgs) {
  const locked = fitToCrop || frameLocked;
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [draft, setDraft] = useState<{ crop: NormalizedCrop; guides: CropGuides } | null>(null);
  /** A finger is on the canvas (the corner fill hides meanwhile, #316). */
  const [touching, setTouching] = useState(false);
  const activeCrop = draft?.crop ?? crop;
  const draftRef = useRef<NormalizedCrop | null>(null);
  const guideRef = useRef(NO_CROP_GUIDES);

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

  useViewGlide({ viewTfRef, setViewTf, crop, baseBox, containerSize, fitToCrop, zoomToCrop });

  const resetZoom = () => {
    applyViewTf({ zoom: 1, panX: 0, panY: 0 });
  };

  const tap = useTapTracker();
  const lastTapAt = useRef(0);
  const loupe = useCropLoupeGesture(!locked);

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
    locked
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

  const applyLiveCrop = (next: NormalizedCrop, mode: DragMode) => {
    const edges = locked || aspectLock !== 'free' ? null : cropEdges ?? null;
    const snapped = snapCropEdges(next, mode, edges, imgBox, guideRef.current);
    if (snapped.latched) haptic('snap');
    guideRef.current = snapped.guides;
    draftRef.current = snapped.crop;
    setDraft({ crop: snapped.crop, guides: snapped.guides });
  };

  const beginPinchView = (evt: GestureResponderEvent) => {
    const t = evt.nativeEvent.touches;
    const a = t?.[0];
    const b = t?.[1];
    if (!a || !b) return;
    loupe.cancel();
    guideRef.current = NO_CROP_GUIDES;
    setDraft((current) => current && { ...current, guides: NO_CROP_GUIDES });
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
    if (pinchOnly) return false;
    const { locationX, locationY } = evt.nativeEvent;
    if ((onEmptyTap || onPick) && locked) return true;
    if (onTapPoint && !locked && insideImage(locationX, locationY)) return true;
    return detectMode(locationX, locationY) !== 'NONE';
  };

  const onResponderGrant = (evt: GestureResponderEvent) => {
    setTouching(true);
    const touches = evt.nativeEvent.touches;
    if (touches && touches.length >= 2) {
      tap.cancel();
      beginPinchView(evt);
      return;
    }
    const { locationX, locationY, pageX, pageY } = evt.nativeEvent;
    const mode = pinchOnly ? 'NONE' : detectMode(locationX, locationY);
    loupe.begin(mode, { x: pageX, y: pageY }, { x: locationX, y: locationY });
    // Handle taps activate the loupe and are routed separately from taps on the picture.
    if (pinchOnly || mode === 'PAN_VIEW' && !onEmptyTap && !onPick) tap.cancel();
    else tap.start(locationX, locationY, pageX, pageY);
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
    if (isCropHandle(mode)) loupe.move({ x: evt.nativeEvent.pageX, y: evt.nativeEvent.pageY });
    applyLiveCrop(dragCrop(mode, startCrop, dx, dy, normRatio), mode);
  };

  const onResponderEnd = (commit: boolean) => {
    if (!commit) tap.cancel();
    const tapped = tap.end();
    const mode = dragRef.current.mode;
    loupe.end(mode, tapped);
    const at = isCropHandle(mode) ? null : tapped;
    // Double tap: back to the whole picture (there is no zoom button any more).
    if (at && !onPick) {
      const now = Date.now();
      if (now - lastTapAt.current < Motion.doubleTapMs && viewTfRef.current.zoom > 1.01) {
        lastTapAt.current = 0;
        resetZoom();
      } else {
        lastTapAt.current = now;
      }
    }
    if (at && locked) onEmptyTap?.();
    if (at && onPick && insideImage(at.x, at.y)) onPick((at.x - imgBox.left) / imgBox.width, (at.y - imgBox.top) / imgBox.height);
    if (at && onTapPoint && !locked && imgBox.width > 0 && imgBox.height > 0) {
      onTapPoint(clamp((at.x - imgBox.left) / imgBox.width, 0, 1), clamp((at.y - imgBox.top) / imgBox.height, 0, 1));
    }
    setTouching(false);
    dragRef.current.mode = 'NONE';
    guideRef.current = NO_CROP_GUIDES;
    const committed = draftRef.current;
    draftRef.current = null;
    if (commit && committed) {
      onCommitCrop(committed);
    }
    setDraft(null);
  };

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setContainerSize({ width, height });
  };

  return {
    onLayout,
    /** Size of the canvas (for the picture glide). */
    containerSize,
    imgBox,
    activeCrop,
    /** A finger is changing the crop right now (size pill, #315). */
    dragging: draft !== null,
    touching,
    cropGuides: cropEdges && !locked ? draft?.guides ?? NO_CROP_GUIDES : NO_CROP_GUIDES,
    loupe,
    responderProps: {
      onStartShouldSetResponder,
      onMoveShouldSetResponder: () => true,
      onResponderGrant,
      onResponderMove,
      onResponderRelease: () => onResponderEnd(true),
      onResponderTerminate: () => onResponderEnd(false),
    },
  };
}
