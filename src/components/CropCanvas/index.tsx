/** Editor canvas: the media with crop frame, handles, texts, pen and cut-out preview, plus its gestures. */
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { useSharedValue } from 'react-native-reanimated';
import type { LayerDraft } from './useLayerGesture';
import { Colors, Motion, Radii } from '../../theme';
import type {
  BrushStroke,
  MemeTextBox,
  MemeTextItem,
  MemeTextLayout,
  AspectLock,
  BorderStyle,
  BorderKind,
  CornerRadii,
  CropEdgeLines,
  LoadedMedia,
  LookSettings,
  NormalizedCrop,
  PaintStroke,
} from '../../types';
import { useTheme } from '../../ThemeContext';
import { LookLayer } from '../ui/LookLayer';
import { PenLayer } from './PaintLayer';
import type { PenShape } from '../EditorScreen/look/penShapeMath';
import { BrushLayer } from './BrushLayer';
import { useBoxGlide } from './useBoxGlide';
import { CropFramePreview } from './CropFramePreview';
import { CropHandles } from './CropHandles';
import { AreaFrames } from './AreaFrames';
import { CropEdgeGuides } from './CropEdgeGuides';
import { CropLoupe } from './CropLoupe';
import { HorizonLayer } from './HorizonLayer';
import type { HorizonPoint } from '../EditorScreen/crop/horizonMath';
import { resolveRadii, roundedStyle, scaleRadii } from '../EditorScreen/crop/cornerRoundingMath';
import { CropMasks } from './CropMasks';
import { CutoutStage, type DotsRun } from './CutoutStage';
import { CutoutSubjectLayer } from './CutoutSubjectLayer';
import { createLiveStroke } from './liveStroke';
import { useSubjectLiftGate } from './useSubjectLiftGate';
import { MemeTextLayer } from './MemeTextLayer';
import { ZoomHud } from './ZoomHud';
import { PenSizeHint } from './PenSizeHint';
import { PipetteLayer } from './PipetteLayer';
import { SubjectOutline } from './SubjectOutline';
import { useCropGestures } from './useCropGestures';
import { useLoupeFrame } from './useLoupeFrame';

export { fitCropToAspectLock } from './cropMath';

interface CropCanvasProps {
  media: LoadedMedia;
  crop: NormalizedCrop;
  aspectLock: AspectLock;
  onCommitCrop: (next: NormalizedCrop) => void;
  cornerRadiusRatio: number;
  cornerRadii?: CornerRadii;
  borderStyle: BorderStyle;
  borderWidthPx: number;
  borderKind?: BorderKind;
  cornerRepairUri?: string;
  borderGapPx?: number;
  /** Outside the crop tab: zoom so the crop fills the canvas. */
  fitToCrop?: boolean;
  /** Crop tab: a short tap on the picture ("Tippe aufs GIF"), x/y from 0 to 1. */
  onTapPoint?: (x: number, y: number) => void;
  cropEdges?: CropEdgeLines | null;
  /** Other places the GIF may be (#462), as dashed frames. */
  otherAreas?: NormalizedCrop[];
  /** Thirds grid inside the crop ("Hilfe → Raster"). */
  showGrid?: boolean;
  showGridWhileDragging?: boolean;
  /** "Hilfe → Zoom" (#301): close to the crop, still editable. */
  zoomToCrop?: boolean;
  /** Drehen, Rundung, Kontur (#314): the crop frame stays put (no handles, edges or size pill). */
  frameLocked?: boolean;
  loupeFrameMs?: number;
  onLoupeActivity?: (active: boolean) => void;
  texts: MemeTextItem[];
  textLayouts: Record<string, MemeTextLayout>;
  selectedTextId: string | null;
  /** Text mode: texts can be selected, dragged and resized. */
  textEditing?: boolean;
  onSelectText: (id: string) => void;
  onDeselectText?: () => void;
  onEditText: (id: string) => void;
  onChangeTextBox: (id: string, box: MemeTextBox) => void;
  /** Chain on a text's frame: closed = even scaling, open = free stretching. */
  onToggleTextLock: (id: string) => void;
  /** Used when `borderStyle` is 'custom'. */
  borderColor?: string;
  /** Still images: show this cut-out PNG instead of the media. */
  cutoutUri?: string | null;
  /** Held down: crossfade back to the original image without discarding the cutout. */
  cutoutPeeking?: boolean;
  /** Cutout segmentation is currently running. */
  cutoutWorking?: boolean;
  /** Pipette on: touches read a colour from the picture instead of cropping. */
  pipette?: { sample: (nx: number, ny: number) => Promise<string>; onRelease: (colour: Promise<string | null>) => void } | null;
  /** "Winkel" ruler moved, tilted copy not made yet: turn the picture this much more (degrees). */
  tiltPreviewDeg?: number;
  horizon?: { points: HorizonPoint[]; onCommit: (p: HorizonPoint[]) => void; disabled: boolean } | null;
  /** Outline around the cut-out; radius is in 512-sticker pixels. */
  subjectOutline?: { color: string; radius512: number; clipAtEdge: boolean } | null;
  /**
   * With a cut-out: the removed background stays faintly visible in the editor
   * (`opacity` 0..1, optional `tint` laid over it). Never part of the sticker.
   */
  /** `solid`: the background goes into the sticker as a filled colour, shown the same way here. */
  cutoutBackdrop?: { opacity: number; tint: string | null; solid?: boolean } | null;
  /** "Freistellen" is open: glowing subjects to tap, strokes over the cut-out, "Punkte" when it is new. */
  cutoutStage?: {
    /** Photo or frame the stage works on. */
    uri: string;
    glow: number[][];
    pendingStrokes: BrushStroke[];
    /** Taps pick subjects (no pen in hand). */
    onPick?: (x: number, y: number) => void;
    /** Middle of the subject, where "Punkte" starts; null = painted by hand, nothing lifts. */
    revealFrom: { x: number; y: number } | null;
    /** Cutting the same picture out again plays the arrival again. */
    replay: boolean;
    onCutoutShown?: (uri: string) => void;
  } | null;
  /** "Freistellen" pen: when set, one finger paints and two zoom. */
  brush?: {
    size: number;
    erase: boolean;
    /** "Umkreisen": draw a ring instead of a line. */
    ring: 'area' | 'subject' | null;
    onStroke: (stroke: BrushStroke) => void;
    /** A finger starts or stops painting. */
    onPainting?: (painting: boolean) => void;
    /** "Größe" is being changed: shows the pen in the middle. */
    sizing: boolean;
  } | null;
  /** "Look": colour filter of the picture (React Native `filter`, Android 12+). */
  look?: LookSettings;
  /** "Text → Stift": when set, touches draw instead of cropping. */
  pen?: {
    color: string;
    size: number;
    /** Marker: the line is drawn see-through (0..1). */
    opacity?: number;
    /** S6: the next line is a circle or rectangle pulled from start to end. */
    shape?: PenShape;
    onStroke: (stroke: PaintStroke) => void;
    /** "Radierer" on: erase with the touch path instead of drawing. */
    onErase?: ((path: PaintStroke, aspect: number) => void) | null;
  } | null;
  videoRenderer?: (frameStyle: {
    width: number;
    height: number;
    left: number;
    top: number;
  }) => React.ReactNode;
}

export const CropCanvas: React.FC<CropCanvasProps> = ({
  media,
  crop,
  aspectLock,
  onCommitCrop,
  cornerRadiusRatio,
  cornerRadii,
  borderStyle,
  borderWidthPx,
  borderKind,
  cornerRepairUri,
  borderGapPx,
  fitToCrop = false,
  onTapPoint,
  cropEdges,
  otherAreas,
  showGrid = true,
  showGridWhileDragging = false,
  zoomToCrop = false,
  frameLocked = false,
  loupeFrameMs = 0,
  onLoupeActivity,
  texts,
  textLayouts,
  selectedTextId,
  textEditing = false,
  onSelectText,
  onDeselectText,
  onEditText,
  onChangeTextBox,
  onToggleTextLock,
  borderColor = '#FFFFFF',
  cutoutUri = null,
  cutoutPeeking = false,
  cutoutWorking = false,
  pipette = null,
  tiltPreviewDeg = 0,
  horizon = null,
  subjectOutline = null,
  cutoutBackdrop = null,
  cutoutStage = null,
  brush = null,
  look,
  pen = null,
  videoRenderer,
}) => {
  const layerDraft: LayerDraft = useSharedValue<{ id: string; box: MemeTextBox } | null>(null);
  useEffect(() => {
    const live = layerDraft.get();
    if (!live) return;
    const committed = texts.find((item) => item.id === live.id)?.box;
    if (!committed || (committed.x === live.box.x && committed.y === live.box.y && committed.w === live.box.w && committed.h === live.box.h && committed.r === live.box.r)) layerDraft.set(null);
  }, [texts, layerDraft]);
  const { onLayout, containerSize, imgBox, activeCrop, dragging, touching, cropGuides, loupe, responderProps } = useCropGestures({
    media, crop, aspectLock, onCommitCrop, fitToCrop, onTapPoint, cropEdges, zoomToCrop, frameLocked, pinchOnly: !!horizon, onEmptyTap: textEditing ? onDeselectText : undefined, onPick: cutoutStage?.onPick,
  });
  const locked = fitToCrop || frameLocked;
  const { colors } = useTheme();
  const liftNonce = useSubjectLiftGate(cutoutUri, cutoutPeeking, cutoutWorking, cutoutStage?.replay);
  const [liveStroke] = useState(createLiveStroke);
  const [dots, setDots] = useState<DotsRun | null>(null);
  const revealFrom = cutoutStage?.revealFrom ?? null;
  // Played once: a stage that opens again later (other tab and back) must not start it again.
  useEffect(() => {
    if (!dots) return;
    const timer = setTimeout(() => setDots(null), Motion.cutoutDots.doneMs);
    return () => clearTimeout(timer);
  }, [dots]);
  const frameUri = useLoupeFrame(media, loupeFrameMs, loupe.visible, loupe.session);
  const loupeUri = (cutoutPeeking ? null : cutoutUri) ?? (media.kind === 'static' ? media.uri : frameUri);
  const loupeVisible = loupe.visible;
  useEffect(() => { onLoupeActivity?.(loupeVisible); }, [onLoupeActivity, loupeVisible]);
  useEffect(() => () => { onLoupeActivity?.(false); }, [onLoupeActivity]);

  const cropPx = {
    left: imgBox.left + activeCrop.x * imgBox.width,
    top: imgBox.top + activeCrop.y * imgBox.height,
    width: activeCrop.width * imgBox.width,
    height: activeCrop.height * imgBox.height,
  };

  // Screen size of one 512-sticker pixel, as used for the border preview.
  const lookBounds = [
    cropPx.left, cropPx.top, cropPx.left + cropPx.width, cropPx.top + cropPx.height,
  ] as const;

  const stickerPx = Math.max(1, cropPx.width, cropPx.height) / 512;

  const glideStyle = useBoxGlide(imgBox, containerSize);

  const pixelW = Math.round(activeCrop.width * media.width);
  const pixelH = Math.round(activeCrop.height * media.height);

  return (
    <View style={styles.root} onLayout={onLayout} testID="crop-canvas-root">
      {imgBox.width > 0 && imgBox.height > 0 && (
        <Animated.View style={[StyleSheet.absoluteFill, glideStyle]} pointerEvents="box-none">
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {media.kind === 'video' && videoRenderer ? (
            <LookLayer style={StyleSheet.absoluteFill} look={look} lookBounds={lookBounds}>
              {videoRenderer(imgBox)}
            </LookLayer>
          ) : (
            <CutoutSubjectLayer
              media={media}
              imgBox={imgBox}
              look={look}
              lookBounds={lookBounds}
              tiltPreviewDeg={tiltPreviewDeg}
              cutoutUri={cutoutUri}
              cutoutPeeking={cutoutPeeking}
              liftNonce={liftNonce}
              lifts={!cutoutStage || revealFrom !== null}
              onReveal={revealFrom ? (id) => setDots({ id, ...revealFrom }) : undefined}
              pendingStrokes={cutoutStage?.pendingStrokes}
              live={liveStroke}
              onCutoutShown={cutoutStage?.onCutoutShown}
              subjectOutline={subjectOutline}
              stickerPx={stickerPx}
              cutoutBackdrop={cutoutBackdrop}
            />
          )}
          {cutoutStage ? (
            <LookLayer style={StyleSheet.absoluteFill} look={look} lookBounds={lookBounds}>
              <CutoutStage uri={cutoutStage.uri} imgBox={imgBox} scrim={colors.cutoutScrim} glow={cutoutStage.glow}
                pending={cutoutStage.pendingStrokes} live={liveStroke} dots={cutoutUri ? dots : null} />
            </LookLayer>
          ) : null}
          {cutoutStage && cutoutUri && subjectOutline ? (
            <SubjectOutline above uri={cutoutUri} imgBox={imgBox} radius={subjectOutline.radius512 * stickerPx} color={subjectOutline.color}
              clipAtEdge={subjectOutline.clipAtEdge} pending={cutoutStage.pendingStrokes} live={liveStroke} />
          ) : null}
          </View>
          {loupeVisible && frameUri ? (
            <LookLayer style={StyleSheet.absoluteFill} look={look} lookBounds={lookBounds} pointerEvents="none">
              <Image source={{ uri: frameUri }} style={[styles.media, imgBox]} resizeMode="stretch" />
            </LookLayer>
          ) : null}

          {/* The fill is drawn for the committed crop: hidden while a finger is on the picture (#316). */}
          {cornerRepairUri && !touching && !tiltPreviewDeg && <LookLayer style={{ position: 'absolute', ...cropPx, ...roundedStyle(scaleRadii(resolveRadii(cornerRadiusRatio, cornerRadii), Math.min(cropPx.width, cropPx.height))), overflow: 'hidden' }} look={look}>
            <Image source={{ uri: cornerRepairUri }} style={StyleSheet.absoluteFill} resizeMode="stretch" />
          </LookLayer>}
          <CropMasks imgBox={imgBox} cropPx={cropPx} cornerRadiusRatio={cornerRadiusRatio} cornerRadii={cornerRadii} />

          <CropFramePreview
            cropPx={cropPx}
            cornerRadiusRatio={cornerRadiusRatio} cornerRadii={cornerRadii}
            borderStyle={borderStyle}
            borderWidthPx={borderWidthPx}
            borderKind={borderKind}
            borderGapPx={borderGapPx}
            borderColor={borderColor}
            showGrid={showGrid || (showGridWhileDragging && dragging)}
          />

          {otherAreas && !locked ? <AreaFrames areas={otherAreas} imgBox={imgBox} /> : null}
          {/* Handles only where the crop can be changed. */}
          {!locked ? <CropEdgeGuides guides={cropGuides} box={imgBox} /> : null}
          {locked ? null : <CropHandles cropPx={cropPx} />}

          {/* Full Gesture Touch Capture Layer (1-finger crop/pan + 2-finger image zoom) */}
          <View style={StyleSheet.absoluteFill} {...responderProps} />

          {/* Above the crop gestures so the texts can be grabbed in text mode. */}
          <MemeTextLayer
            draft={layerDraft}
            cropPx={cropPx}
            cornerRadiusRatio={cutoutUri ? 0 : cornerRadiusRatio} cornerRadii={cutoutUri ? undefined : cornerRadii}
            texts={texts}
            layouts={textLayouts}
            selectedId={selectedTextId}
            editing={textEditing}
            onSelect={onSelectText}
            onEdit={onEditText}
            onChangeBox={onChangeTextBox}
            onToggleLock={onToggleTextLock}
          />

          {pen ? (
            <PenLayer imgBox={imgBox} color={pen.color} size={pen.size} opacity={pen.opacity} shape={pen.shape}
              onStroke={pen.onStroke} onErase={pen.onErase} onEmptyTap={onDeselectText} />
          ) : null}
          {/* "Stift" (#309): the selected layer can still be moved; every other touch draws. */}
          {pen && !pen.onErase && selectedTextId ? (
            <MemeTextLayer
            draft={layerDraft}
              touchOnly
              cropPx={cropPx}
              cornerRadiusRatio={cutoutUri ? 0 : cornerRadiusRatio} cornerRadii={cutoutUri ? undefined : cornerRadii}
              texts={texts}
              layouts={textLayouts}
              selectedId={selectedTextId}
              editing
              onSelect={onSelectText}
              onEdit={onSelectText}
              onChangeBox={onChangeTextBox}
              onToggleLock={onToggleTextLock}
            />
          ) : null}

          {brush ? (
            <BrushLayer
              imgBox={imgBox}
              brushSize={brush.size}
              erase={brush.erase}
              ring={brush.ring}
              live={liveStroke}
              onStroke={brush.onStroke}
              onPainting={brush.onPainting}
              pinch={responderProps}
            />
          ) : null}

          {horizon && <HorizonLayer box={imgBox} {...horizon} pinch={responderProps} />}
          {pipette ? <PipetteLayer imgBox={imgBox} sample={pipette.sample} onRelease={pipette.onRelease} /> : null}
          {!pipette && !locked && loupe.session > 0 ? (
            <CropLoupe uri={loupeUri} visible={loupeVisible} viewport={containerSize} point={loupe.point}
              imgBox={imgBox} cropPx={cropPx} cornerRadiusRatio={cornerRadiusRatio} cornerRadii={cornerRadii} look={look} />
          ) : null}

          <ZoomHud
            aspectLock={aspectLock}
            pixelW={pixelW}
            pixelH={pixelH}
            active={dragging && !locked}
          />
        </Animated.View>
      )}
      {brush && !brush.ring ? <PenSizeHint size={brush.size} erase={brush.erase} visible={brush.sizing} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.canvasBg,
    borderRadius: Radii.card,
    overflow: 'hidden',
    position: 'relative',
  },
  media: {
    position: 'absolute',
  },
});
