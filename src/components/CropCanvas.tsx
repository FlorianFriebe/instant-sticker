import React, { useMemo, useRef, useState } from 'react';
import {
  GestureResponderEvent,
  Image,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Lock, MagnifyingGlassPlus } from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../theme';
import type {
  AspectLock,
  BorderStyle,
  LoadedMedia,
  NormalizedCrop,
} from '../types';

interface CropCanvasProps {
  media: LoadedMedia;
  crop: NormalizedCrop;
  aspectLock: AspectLock;
  onCommitCrop: (next: NormalizedCrop) => void;
  cornerRadiusRatio: number;
  borderStyle: BorderStyle;
  borderWidthPx: number;
  topText?: string;
  bottomText?: string;
  textSizeScale?: number;
  videoRenderer?: (frameStyle: {
    width: number;
    height: number;
    left: number;
    top: number;
  }) => React.ReactNode;
}

type DragMode =
  | 'NONE'
  | 'MOVE_CROP'
  | 'PAN_VIEW'
  | 'PINCH_VIEW'
  | 'TL'
  | 'TR'
  | 'BL'
  | 'BR'
  | 'T'
  | 'B'
  | 'L'
  | 'R';

const MIN_CROP_FRAC = 0.05;
const MAX_VIEW_ZOOM = 5.0;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getTargetPixelRatio(lock: AspectLock): number | null {
  switch (lock) {
    case '1:1':
      return 1;
    case '4:5':
      return 4 / 5;
    case '16:9':
      return 16 / 9;
    default:
      return null;
  }
}

export function fitCropToAspectLock(
  current: NormalizedCrop,
  mediaWidth: number,
  mediaHeight: number,
  lock: AspectLock
): NormalizedCrop {
  const pxRatio = getTargetPixelRatio(lock);
  if (!pxRatio || mediaWidth <= 0 || mediaHeight <= 0) return current;

  const normRatio = pxRatio * (mediaHeight / mediaWidth);
  const cx = current.x + current.width / 2;
  const cy = current.y + current.height / 2;

  let w = current.width;
  let h = w / normRatio;
  if (h > 1) {
    h = 1;
    w = h * normRatio;
  }
  if (w > 1) {
    w = 1;
    h = w / normRatio;
  }
  if (w < MIN_CROP_FRAC) {
    w = MIN_CROP_FRAC;
    h = w / normRatio;
  }
  if (h < MIN_CROP_FRAC) {
    h = MIN_CROP_FRAC;
    w = h * normRatio;
  }
  const cap = Math.min(1 / Math.max(w, 0.001), 1 / Math.max(h, 0.001), 1);
  w *= cap;
  h *= cap;

  const x = clamp(cx - w / 2, 0, Math.max(0, 1 - w));
  const y = clamp(cy - h / 2, 0, Math.max(0, 1 - h));
  return { x, y, width: w, height: h };
}

interface ViewTransform {
  zoom: number;
  panX: number;
  panY: number;
}

export const CropCanvas: React.FC<CropCanvasProps> = ({
  media,
  crop,
  aspectLock,
  onCommitCrop,
  cornerRadiusRatio,
  borderStyle,
  borderWidthPx,
  topText = '',
  bottomText = '',
  textSizeScale = 1,
  videoRenderer,
}) => {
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
  const effectiveViewTf = viewTf;

  // Base 1x fitted rectangle of the media inside container
  const baseBox = useMemo(() => {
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

  const clampPan = (zoom: number, panX: number, panY: number): ViewTransform => {
    if (zoom <= 1.01) return { zoom: 1, panX: 0, panY: 0 };
    const maxPanX = Math.max(0, (baseBox.width * zoom - containerSize.width) / 2 + 48);
    const maxPanY = Math.max(0, (baseBox.height * zoom - containerSize.height) / 2 + 48);
    return {
      zoom,
      panX: clamp(panX, -maxPanX, maxPanX),
      panY: clamp(panY, -maxPanY, maxPanY),
    };
  };

  // Displayed media rect in container coordinates after viewport zoom + pan
  const imgBox = useMemo(() => {
    const z = effectiveViewTf.zoom;
    const w = baseBox.width * z;
    const h = baseBox.height * z;
    const cx = containerSize.width / 2 + effectiveViewTf.panX;
    const cy = containerSize.height / 2 + effectiveViewTf.panY;
    return {
      left: cx - w / 2,
      top: cy - h / 2,
      width: w,
      height: h,
    };
  }, [baseBox, containerSize, effectiveViewTf]);

  const applyViewTf = (next: ViewTransform) => {
    viewTfRef.current = next;
    setViewTf(next);
  };

  // Zoom directly onto the current crop box so small cutouts fill ~72% of the viewport!
  const handleZoomToCrop = () => {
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

  const handleResetZoom = () => {
    applyViewTf({ zoom: 1, panX: 0, panY: 0 });
  };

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

  const detectMode = (touchX: number, touchY: number): DragMode => {
    if (imgBox.width <= 0 || imgBox.height <= 0) return 'NONE';
    const c = draftRef.current ?? crop;

    const left = imgBox.left + c.x * imgBox.width;
    const top = imgBox.top + c.y * imgBox.height;
    const right = left + c.width * imgBox.width;
    const bottom = top + c.height * imgBox.height;
    const boxW = right - left;
    const boxH = bottom - top;
    const minSide = Math.min(boxW, boxH);

    // Adaptive handle hit-slop: shrinks on small boxes so the center ALWAYS stays draggable!
    const innerPad = clamp(minSide * 0.24, 8, 22);
    const outerSlop = 26;

    // 1. Center-priority MOVE zone so moving small cutouts NEVER fails!
    if (
      touchX >= left + innerPad &&
      touchX <= right - innerPad &&
      touchY >= top + innerPad &&
      touchY <= bottom - innerPad
    ) {
      return 'MOVE_CROP';
    }

    // 2. Corner & edge handle detection (extends outward more than inward)
    const nearL = touchX >= left - outerSlop && touchX <= left + innerPad;
    const nearR = touchX >= right - innerPad && touchX <= right + outerSlop;
    const nearT = touchY >= top - outerSlop && touchY <= top + innerPad;
    const nearB = touchY >= bottom - innerPad && touchY <= bottom + outerSlop;

    if (nearL && nearT) return 'TL';
    if (nearR && nearT) return 'TR';
    if (nearL && nearB) return 'BL';
    if (nearR && nearB) return 'BR';

    const withinX = touchX >= left - outerSlop && touchX <= right + outerSlop;
    const withinY = touchY >= top - outerSlop && touchY <= bottom + outerSlop;

    if (nearT && withinX) return 'T';
    if (nearB && withinX) return 'B';
    if (nearL && withinY) return 'L';
    if (nearR && withinY) return 'R';

    // 3. Inside fallback (for ultra-tiny boxes) -> MOVE_CROP
    if (touchX >= left && touchX <= right && touchY >= top && touchY <= bottom) {
      return 'MOVE_CROP';
    }

    // 4. Dragging outside the crop box when zoomed in -> smoothly pan the zoomed image!
    if (viewTfRef.current.zoom > 1.02) {
      return 'PAN_VIEW';
    }
    return 'NONE';
  };

  const applyLiveCrop = (next: NormalizedCrop) => {
    draftRef.current = next;
    setDraftCrop(next);
  };

  const beginPinchView = (evt: GestureResponderEvent) => {
    const t = evt.nativeEvent.touches;
    if (!t || t.length < 2) return;
    const dist = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
    const midX = (t[0].pageX + t[1].pageX) / 2;
    const midY = (t[0].pageY + t[1].pageY) / 2;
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

  const handleResponderGrant = (evt: GestureResponderEvent) => {
    const touches = evt.nativeEvent.touches;
    if (touches && touches.length >= 2) {
      beginPinchView(evt);
      return;
    }
    const { locationX, locationY, pageX, pageY } = evt.nativeEvent;
    const mode = detectMode(locationX, locationY);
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

  const handleResponderMove = (evt: GestureResponderEvent) => {
    if (imgBox.width <= 0 || imgBox.height <= 0) return;
    const touches = evt.nativeEvent.touches;

    // 2-Finger Pinch: zooms INTO the image/video (1x..5x) + pans smoothly!
    if (touches && touches.length >= 2) {
      if (dragRef.current.mode !== 'PINCH_VIEW') {
        beginPinchView(evt);
        return;
      }
      const { pinchStartDist, pinchMidX, pinchMidY, startView } =
        dragRef.current;
      const dist = Math.hypot(
        touches[0].pageX - touches[1].pageX,
        touches[0].pageY - touches[1].pageY
      );
      const midX = (touches[0].pageX + touches[1].pageX) / 2;
      const midY = (touches[0].pageY + touches[1].pageY) / 2;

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

    if (mode === 'MOVE_CROP') {
      const nx = clamp(startCrop.x + dx, 0, 1 - startCrop.width);
      const ny = clamp(startCrop.y + dy, 0, 1 - startCrop.height);
      applyLiveCrop({
        x: nx,
        y: ny,
        width: startCrop.width,
        height: startCrop.height,
      });
      return;
    }

    // Locked aspect ratio resizing (stays locked!)
    if (normRatio !== null) {
      const sLeft = startCrop.x;
      const sTop = startCrop.y;
      const sRight = startCrop.x + startCrop.width;
      const sBottom = startCrop.y + startCrop.height;
      const sCx = (sLeft + sRight) / 2;
      const sCy = (sTop + sBottom) / 2;

      if (mode === 'TL' || mode === 'TR' || mode === 'BL' || mode === 'BR') {
        const anchorX = mode === 'TL' || mode === 'BL' ? sRight : sLeft;
        const anchorY = mode === 'TL' || mode === 'TR' ? sBottom : sTop;
        const dirX = mode === 'TL' || mode === 'BL' ? -1 : 1;
        const dirY = mode === 'TL' || mode === 'TR' ? -1 : 1;

        const maxW = dirX === -1 ? anchorX : 1 - anchorX;
        const maxH = dirY === -1 ? anchorY : 1 - anchorY;
        const maxValidW = Math.min(maxW, maxH * normRatio);
        const minValidW = Math.max(MIN_CROP_FRAC, MIN_CROP_FRAC * normRatio);

        const rawW = startCrop.width + dirX * dx;
        const rawH = startCrop.height + dirY * dy;
        const wFromH = rawH * normRatio;
        const chosenW =
          Math.abs(rawW - startCrop.width) >= Math.abs(wFromH - startCrop.width)
            ? rawW
            : wFromH;

        const finalW = clamp(chosenW, Math.min(minValidW, maxValidW), maxValidW);
        const finalH = finalW / normRatio;

        const left = dirX === -1 ? anchorX - finalW : anchorX;
        const top = dirY === -1 ? anchorY - finalH : anchorY;
        applyLiveCrop({ x: left, y: top, width: finalW, height: finalH });
        return;
      }

      if (mode === 'L' || mode === 'R') {
        const anchorX = mode === 'L' ? sRight : sLeft;
        const dirX = mode === 'L' ? -1 : 1;
        const maxW = Math.min(dirX === -1 ? anchorX : 1 - anchorX, normRatio);
        const minW = Math.max(MIN_CROP_FRAC, MIN_CROP_FRAC * normRatio);
        const finalW = clamp(
          startCrop.width + dirX * dx,
          Math.min(minW, maxW),
          maxW
        );
        const finalH = finalW / normRatio;
        const left = dirX === -1 ? anchorX - finalW : anchorX;
        const top = clamp(sCy - finalH / 2, 0, Math.max(0, 1 - finalH));
        applyLiveCrop({ x: left, y: top, width: finalW, height: finalH });
        return;
      }

      if (mode === 'T' || mode === 'B') {
        const anchorY = mode === 'T' ? sBottom : sTop;
        const dirY = mode === 'T' ? -1 : 1;
        const maxH = Math.min(
          dirY === -1 ? anchorY : 1 - anchorY,
          1 / normRatio
        );
        const minH = Math.max(MIN_CROP_FRAC, MIN_CROP_FRAC / normRatio);
        const finalH = clamp(
          startCrop.height + dirY * dy,
          Math.min(minH, maxH),
          maxH
        );
        const finalW = finalH * normRatio;
        const top = dirY === -1 ? anchorY - finalH : anchorY;
        const left = clamp(sCx - finalW / 2, 0, Math.max(0, 1 - finalW));
        applyLiveCrop({ x: left, y: top, width: finalW, height: finalH });
        return;
      }
    }

    // Freeform resizing
    let left = startCrop.x;
    let top = startCrop.y;
    let right = startCrop.x + startCrop.width;
    let bottom = startCrop.y + startCrop.height;

    if (mode === 'TL' || mode === 'L' || mode === 'BL') {
      left = clamp(startCrop.x + dx, 0, right - MIN_CROP_FRAC);
    }
    if (mode === 'TR' || mode === 'R' || mode === 'BR') {
      right = clamp(right + dx, left + MIN_CROP_FRAC, 1);
    }
    if (mode === 'TL' || mode === 'T' || mode === 'TR') {
      top = clamp(startCrop.y + dy, 0, bottom - MIN_CROP_FRAC);
    }
    if (mode === 'BL' || mode === 'B' || mode === 'BR') {
      bottom = clamp(bottom + dy, top + MIN_CROP_FRAC, 1);
    }

    applyLiveCrop({
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
    });
  };

  const handleResponderEnd = () => {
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

  const cropPx = {
    left: imgBox.left + activeCrop.x * imgBox.width,
    top: imgBox.top + activeCrop.y * imgBox.height,
    width: activeCrop.width * imgBox.width,
    height: activeCrop.height * imgBox.height,
  };

  const minCropSide = Math.min(cropPx.width, cropPx.height);
  const previewRadius = minCropSide * cornerRadiusRatio;
  const maxCropSide = Math.max(1, Math.max(cropPx.width, cropPx.height));
  const previewScaleFrom512 = maxCropSide / 512;
  const previewBorderWidth =
    borderStyle === 'none'
      ? 0
      : Math.max(1.5, borderWidthPx * previewScaleFrom512);
  const previewBorderColor =
    borderStyle === 'white'
      ? Colors.stickerBorderWhite
      : borderStyle === 'black'
      ? Colors.stickerBorderBlack
      : 'transparent';

  const pixelW = Math.round(activeCrop.width * media.width);
  const pixelH = Math.round(activeCrop.height * media.height);
  const badgeLabel =
    aspectLock === 'free'
      ? `${pixelW} × ${pixelH}`
      : `${aspectLock} · ${pixelW}×${pixelH}`;

  const previewFontSize = clamp(
    minCropSide * 0.145 * textSizeScale,
    11,
    38
  );

  const isZoomed = effectiveViewTf.zoom > 1.05;

  return (
    <View style={styles.root} onLayout={onLayout}>
      {imgBox.width > 0 && imgBox.height > 0 && (
        <>
          {media.kind === 'video' && videoRenderer ? (
            videoRenderer(imgBox)
          ) : (
            <Image
              source={{ uri: media.uri }}
              style={[
                styles.media,
                {
                  left: imgBox.left,
                  top: imgBox.top,
                  width: imgBox.width,
                  height: imgBox.height,
                },
              ]}
              resizeMode="stretch"
            />
          )}

          {/* Dimmed masks around crop area */}
          <View
            pointerEvents="none"
            style={[
              styles.mask,
              {
                left: imgBox.left,
                top: imgBox.top,
                width: imgBox.width,
                height: Math.max(0, cropPx.top - imgBox.top),
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.mask,
              {
                left: imgBox.left,
                top: cropPx.top + cropPx.height,
                width: imgBox.width,
                height: Math.max(
                  0,
                  imgBox.top + imgBox.height - (cropPx.top + cropPx.height)
                ),
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.mask,
              {
                left: imgBox.left,
                top: cropPx.top,
                width: Math.max(0, cropPx.left - imgBox.left),
                height: cropPx.height,
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.mask,
              {
                left: cropPx.left + cropPx.width,
                top: cropPx.top,
                width: Math.max(
                  0,
                  imgBox.left + imgBox.width - (cropPx.left + cropPx.width)
                ),
                height: cropPx.height,
              },
            ]}
          />

          {/* Live Sticker Border / Corner Preview */}
          <View
            pointerEvents="none"
            style={[
              styles.cropBox,
              {
                left: cropPx.left,
                top: cropPx.top,
                width: cropPx.width,
                height: cropPx.height,
                borderRadius: previewRadius,
                borderWidth:
                  previewBorderWidth > 0 ? previewBorderWidth : 1.5,
                borderColor:
                  previewBorderWidth > 0 ? previewBorderColor : Colors.whatsapp,
              },
            ]}
          >
            <View style={[styles.gridLineV, { left: '33.33%' }]} />
            <View style={[styles.gridLineV, { left: '66.66%' }]} />
            <View style={[styles.gridLineH, { top: '33.33%' }]} />
            <View style={[styles.gridLineH, { top: '66.66%' }]} />

            {topText.trim().length > 0 && (
              <Text
                numberOfLines={2}
                style={[
                  styles.memeTextTop,
                  { fontSize: previewFontSize, lineHeight: previewFontSize * 1.1 },
                ]}
              >
                {topText.trim().toUpperCase()}
              </Text>
            )}
            {bottomText.trim().length > 0 && (
              <Text
                numberOfLines={2}
                style={[
                  styles.memeTextBottom,
                  { fontSize: previewFontSize, lineHeight: previewFontSize * 1.1 },
                ]}
              >
                {bottomText.trim().toUpperCase()}
              </Text>
            )}
          </View>

          {/* Corner + Edge Handles */}
          <View
            pointerEvents="none"
            style={[
              styles.handlesOverlay,
              {
                left: cropPx.left,
                top: cropPx.top,
                width: cropPx.width,
                height: cropPx.height,
              },
            ]}
          >
            <View style={[styles.cornerHandle, styles.cornerTL]} />
            <View style={[styles.cornerHandle, styles.cornerTR]} />
            <View style={[styles.cornerHandle, styles.cornerBL]} />
            <View style={[styles.cornerHandle, styles.cornerBR]} />

            {cropPx.width > 56 && (
              <>
                <View style={[styles.edgePillH, styles.edgeTop]} />
                <View style={[styles.edgePillH, styles.edgeBottom]} />
              </>
            )}
            {cropPx.height > 56 && (
              <>
                <View style={[styles.edgePillV, styles.edgeLeft]} />
                <View style={[styles.edgePillV, styles.edgeRight]} />
              </>
            )}
          </View>

          {/* Full Gesture Touch Capture Layer (1-finger crop/pan + 2-finger image zoom) */}
          <View
            style={StyleSheet.absoluteFill}
            onStartShouldSetResponder={(evt) => {
              const touches = evt.nativeEvent.touches;
              if (touches && touches.length >= 2) return true;
              return (
                detectMode(
                  evt.nativeEvent.locationX,
                  evt.nativeEvent.locationY
                ) !== 'NONE'
              );
            }}
            onMoveShouldSetResponder={() => true}
            onResponderGrant={handleResponderGrant}
            onResponderMove={handleResponderMove}
            onResponderRelease={handleResponderEnd}
            onResponderTerminate={handleResponderEnd}
          />

          {/* Top Floating HUD: Dimensions + 1-Tap Zoom-to-Crop / Reset */}
          <View pointerEvents="box-none" style={styles.topOverlayPillWrap}>
            <View pointerEvents="none" style={styles.dimBadge}>
              {aspectLock !== 'free' && (
                <Lock size={11} color={Colors.accent} weight="bold" />
              )}
              <Text style={styles.dimBadgeText}>{badgeLabel}</Text>
            </View>

            <View style={styles.zoomBtnsRow}>
              <Pressable onPress={handleZoomToCrop} style={styles.zoomActionBtn}>
                <MagnifyingGlassPlus
                  size={13}
                  color={Colors.accent}
                  weight="bold"
                />
                <Text style={styles.zoomActionText}>
                  Ran{isZoomed ? ` ${effectiveViewTf.zoom.toFixed(1)}×` : ''}
                </Text>
              </Pressable>
              {isZoomed && (
                <Pressable onPress={handleResetZoom} style={styles.zoomResetBtn}>
                  <Text style={styles.zoomResetText}>1×</Text>
                </Pressable>
              )}
            </View>
          </View>
        </>
      )}
    </View>
  );
};

const HANDLE_COLOR = Colors.whatsapp;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.canvasBg,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  media: {
    position: 'absolute',
  },
  mask: {
    position: 'absolute',
    backgroundColor: Colors.canvasMask,
  },
  cropBox: {
    position: 'absolute',
    overflow: 'hidden',
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: Colors.canvasGridLine,
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.canvasGridLine,
  },
  handlesOverlay: {
    position: 'absolute',
  },
  cornerHandle: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderColor: HANDLE_COLOR,
  },
  cornerTL: {
    top: -3,
    left: -3,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 5,
  },
  cornerTR: {
    top: -3,
    right: -3,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 5,
  },
  cornerBL: {
    bottom: -3,
    left: -3,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 5,
  },
  cornerBR: {
    bottom: -3,
    right: -3,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 5,
  },
  edgePillH: {
    position: 'absolute',
    width: 28,
    height: 4,
    borderRadius: 2,
    backgroundColor: HANDLE_COLOR,
    left: '50%',
    marginLeft: -14,
  },
  edgeTop: {
    top: -2.5,
  },
  edgeBottom: {
    bottom: -2.5,
  },
  edgePillV: {
    position: 'absolute',
    width: 4,
    height: 28,
    borderRadius: 2,
    backgroundColor: HANDLE_COLOR,
    top: '50%',
    marginTop: -14,
  },
  edgeLeft: {
    left: -2.5,
  },
  edgeRight: {
    right: -2.5,
  },
  topOverlayPillWrap: {
    position: 'absolute',
    top: 8,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dimBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.overlayDense,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dimBadgeText: {
    color: Colors.textPrimary,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  zoomBtnsRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  zoomActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    backgroundColor: Colors.overlayOpaque,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  zoomActionText: {
    color: Colors.accent,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  zoomResetBtn: {
    backgroundColor: Colors.accentSurface,
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  zoomResetText: {
    color: Colors.textPrimary,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  memeTextTop: {
    position: 'absolute',
    top: '4%',
    left: 6,
    right: 6,
    textAlign: 'center',
    color: Colors.white,
    fontWeight: FontWeight.black,
    textShadowColor: Colors.black,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 5,
  },
  memeTextBottom: {
    position: 'absolute',
    bottom: '5%',
    left: 6,
    right: 6,
    textAlign: 'center',
    color: Colors.white,
    fontWeight: FontWeight.black,
    textShadowColor: Colors.black,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 5,
  },
});
