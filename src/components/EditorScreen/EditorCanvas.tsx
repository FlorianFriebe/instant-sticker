import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useNoticeTimeout } from '../../app/noticeTime';
import { Space } from '../../theme';
import type { LoadedMedia } from '../../types';
import { CropCanvas } from '../CropCanvas';
import { LoopingVideoPreview } from '../LoopingVideoPreview';
import { BackToVideoChip } from './crop/BackToVideoChip';
import { RemovedChip } from './text/RemovedChip';
import { CanvasWorking } from './CanvasWorking';
import { formatSeconds, formatTime } from './crop/editorFormat';
import { TrimBadge } from './trim/TrimBadge';
import { frameNumber } from './trim/trimMath';
import { useGifTrimFrame } from './trim/useGifTrimFrame';
import type { EditorSettings } from './useEditorSettings';
import { useMemeTextLayouts } from './text/useMemeTextLayouts';
import { useTapToFrame } from './crop/useTapToFrame';
import { TapHintChip } from './crop/TapHintChip';
import { useCropEdges } from './crop/useCropEdges';
import { finishPipette, usePipetteOwner } from './color/pipette';
import { usePipetteSample } from './color/usePipetteSample';
import { brushLook } from './look/penShapeMath';

const NO_GLOW: number[][] = [];

interface EditorCanvasProps {
  s: EditorSettings;
  /** The photo as edited (after "Drehen" a turned copy). */
  media: LoadedMedia;
  isAnimated: boolean;
  /** The save sheet is open: the video preview pauses. */
  paused: boolean;
  /** "Fertig" waits for the last cut-out picture. */
  finishing?: boolean;
  /** Room kept free for the tool sheet below. */
  reservedBottom: number;
  /** Start and end were set by "Start und Ende erkennen" (one loop) and not changed since. */
  autoLoop?: boolean;
  /** Where in the sticker the running video is (ms), null while it stands still: the sound follows. */
  onRunMs?: (ms: number | null) => void;
  /** Still image: the part of its sound that plays, shown while "Ton" is open. */
  soundLabel?: string | null;
}

/** The image area of the editor: crop canvas with texts, cut-out, pen and video, plus its badges. */
export function EditorCanvas({ s, media, isAnimated, paused, finishing = false, reservedBottom, autoLoop = false, onRunMs, soundLabel = null }: EditorCanvasProps) {
  const [loupeActive, setLoupeActive] = useState(false);
  const [painting, setPainting] = useState(false);
  // Cut-outs have no frame: corners and border become the outline around the subject.
  const stillCut = s.cutout.active;
  // Videos and GIFs: one cut-out frame stands in for the clip (not while trimming).
  const frame = s.frameCutout.preview;
  const frameCut = frame !== null && s.mode !== 'trim';
  const cutoutShown = stillCut || frameCut;
  const cutoutUri = stillCut ? s.cutout.activeUri : frameCut ? frame.cutoutUri : null;
  const outline = stillCut
    ? { px: s.cutout.outlinePx, color: s.cutout.outlineColor }
    : { px: s.art.frameOutlinePx, color: s.art.frameOutlineColor };
  const parkedGif = useGifTrimFrame(media, s.mode === 'trim', s.parkedMs, s.setPlayheadMs);
  const repairStill = s.cornerFillOpen && !cutoutShown ? s.cornerRepairPreview?.sourceUri : null;
  const shownMedia: LoadedMedia = repairStill ? { ...media, kind: 'static', uri: repairStill } : frameCut ? { ...media, kind: 'static', uri: frame.stillUri } : parkedGif ?? media;
  const working = s.frameCutout.working;
  const cutoutError = s.mode === 'cutout' ? s.cutout.error ?? s.frameCutout.error : null;
  const hint = s.mode === 'cutout' && s.cutout.available && !finishing && !painting ? s.cutout.hint : null;
  // The stage lies over the photo (or the frame of a clip) while "Freistellen" is open.
  const stageUri = s.mode !== 'cutout' ? null : s.cutout.available ? media.uri : s.frameCutout.stillUri;
  const penOn = s.mode === 'cutout' && s.cutout.available && s.cutout.pen !== null;
  const texts = s.memeTexts;
  // Width/height of the cropped image, for the native text layout.
  const cropAspect = (s.crop.width * media.width) / Math.max(1, s.crop.height * media.height);
  const textLayouts = useMemeTextLayouts(texts.texts, cropAspect);
  const art = s.art;
  const paintPen = s.mode === 'text' && art.layerTab === 'pen';
  const cropTab = s.mode === 'crop' && media.textOnly !== true;
  const formatTab = cropTab && s.cropTool === 'format' && !s.cornerFillOpen;
  const help = s.cropHelp;
  const { hintSeen, tapped: dismissHint } = help;
  useNoticeTimeout(formatTab && !hintSeen && !paused, dismissHint, 'long');
  const cropEdges = useCropEdges(
    media,
    cropTab && help.magnet && s.aspectLock === 'free' && s.unlockedCropMode === 'free',
    s.playheadMs
  );
  const tapFrame = useTapToFrame(media, s.parkedMs ?? s.playheadMs, s.applyCropPreset);
  const pipetteOn = usePipetteOwner() !== null;
  const pipetteSample = usePipetteSample(media, s.parkedMs ?? s.playheadMs);

  return (
    <View style={[styles.canvasWrap, { paddingBottom: reservedBottom + Space.xs }]}>
      <View style={styles.canvas}>
        <CropCanvas
          key={media.uri}
          media={shownMedia}
          crop={s.crop}
          aspectLock={s.aspectLock}
          onCommitCrop={s.setCrop}
          cornerRadiusRatio={cutoutShown ? 0 : s.cornerRadiusRatio} cornerRadii={cutoutShown ? undefined : s.cornerRadii}
          borderStyle={cutoutShown ? 'none' : s.borderStyle}
          borderWidthPx={s.borderWidthPx}
          cornerRepairUri={!cutoutShown && s.cornerFill.mode !== 'off' ? s.cornerRepairPreview?.uri : undefined}
          borderKind={s.borderKind}
          borderGapPx={s.borderGapPx}
          cutoutUri={cutoutUri}
          cutoutPeeking={s.cutout.showOriginal}
          cutoutWorking={working}
          tiltPreviewDeg={s.tilt.previewDeg}
          horizon={cropTab && s.cropTool === 'turn' && s.horizon.active && !s.cornerFillOpen ? { points: s.horizon.points,
            onCommit: s.horizon.commitPoints, disabled: s.orienting } : null}
          pipette={pipetteOn ? { sample: pipetteSample, onRelease: (colour) => void finishPipette(colour) } : null}
          subjectOutline={
            cutoutShown && outline.px > 0
              ? { color: outline.color, radius512: outline.px, clipAtEdge: frameCut || s.cutout.clipAtEdge }
              : null
          }
          cutoutBackdrop={
            frameCut && art.frameBackground
              ? { opacity: 1, tint: art.frameBackground, solid: true }
              : cutoutShown
              ? {
                  opacity: s.cutout.backdropOpacity,
                  tint: s.cutout.backdropTint,
                  solid: s.cutout.backdropInSticker,
                }
              : null
          }
          cutoutStage={
            stageUri
              ? {
                  uri: stageUri,
                  glow: s.cutout.on || penOn ? NO_GLOW : s.cutout.glow,
                  pendingStrokes: s.cutout.pendingStrokes,
                  onPick: s.cutout.available && !penOn && !pipetteOn ? (x, y) => s.cutout.tapAt({ x, y }) : undefined,
                  revealFrom: s.cutout.available ? s.cutout.revealFrom : frame?.center ?? null,
                  replay: s.cutout.available,
                  onCutoutShown: s.cutout.available ? s.cutout.markShown : undefined,
                }
              : null
          }
          brush={
            penOn
              ? {
                  size: s.cutout.brushSize,
                  erase: s.cutout.pen === 'erase',
                  ring: s.cutout.shape === 'ring' ? s.cutout.ringKind : null,
                  onStroke: s.cutout.addStroke,
                  onPainting: setPainting,
                  sizing: s.cutout.sizing,
                }
              : null
          }
          look={art.look}
          pen={
            paintPen
              ? {
                  color: art.penColor,
                  size: art.eraser ? art.eraserSize : brushLook(art.penBrush, art.penSize).width,
                  opacity: art.eraser ? 1 : brushLook(art.penBrush, art.penSize).opacity,
                  shape: art.eraser ? 'free' : art.penShape,
                  onStroke: s.lines.addStroke,
                  onErase: art.eraser ? s.lines.eraseWith : null,
                }
              : null
          }
          fitToCrop={s.mode !== 'crop'}
          onTapPoint={
            formatTab && !s.horizon.active
              ? (x, y) => {
                  help.tapped();
                  tapFrame.onTapPoint(x, y);
                }
              : undefined
          }
          cropEdges={cropEdges}
          showGrid={cropTab && help.grid}
          showGridWhileDragging={formatTab}
          zoomToCrop={cropTab && help.zoom}
          frameLocked={cropTab && s.cropTool !== 'format'}
          loupeFrameMs={s.parkedMs ?? s.playheadMs}
          onLoupeActivity={setLoupeActive}
          texts={texts.texts}
          textLayouts={textLayouts}
          selectedTextId={texts.selectedId}
          textEditing={s.mode === 'text' && art.layerTab !== 'pen'}
          onSelectText={texts.select}
          onDeselectText={s.mode === 'text' ? () => texts.select(null) : undefined}
          onEditText={art.layerTab === 'text' ? texts.edit : texts.select}
          onChangeTextBox={texts.setBox}
          onToggleTextLock={texts.toggleLock}
          borderColor={s.borderColor}
          videoRenderer={
            media.kind === 'video'
              ? (box) => (
                  <LoopingVideoPreview
                    uri={media.uri}
                    timing={s.timing}
                    playback={s.playback}
                    reverse={s.reverse}
                    paused={paused || loupeActive || s.cornerFillOpen}
                    scrubMs={s.scrubMs ?? s.parkedMs}
                    onProgressMs={s.setPlayheadMs}
                    onRunMs={onRunMs}
                    box={box}
                  />
                )
              : undefined
          }
        />
        {cutoutError ? <TrimBadge label={cutoutError} announce /> : null}
        {s.mode === 'cutout' && frame && !working && !cutoutError ? (
          <TrimBadge label={`Vorschau: Bild bei ${formatTime(frame.atMs, 1)} · gespeichert wird jedes Bild`} />
        ) : null}
        {hint && !cutoutError ? <TrimBadge label={hint} announce /> : null}
        {finishing ? <CanvasWorking label="Wird fertig gemacht …" /> : null}
        {working ? <CanvasWorking label="Hintergrund wird entfernt …" /> : null}
        {s.canBackToVideo && s.mode !== 'cutout' ? <BackToVideoChip onPress={s.backToVideo} /> : null}
        {formatTab && !paused && !hintSeen ? <TapHintChip /> : null}
        {s.mode === 'text' && texts.removed ? <RemovedChip onUndo={texts.undoRemove} /> : null}
        {cropTab && (help.hintSeen || s.orientation.angle) && s.cornerFoundChip ? (
          <RemovedChip top label={s.cornerFoundChip} action="Füllen" onUndo={s.openCornerFill} />
        ) : null}
        {cropTab && s.cropTool === 'turn' && s.horizon.hint && !s.cornerFillOpen ? <TrimBadge label="Linie entlang einer Kante ziehen" top announce /> : null}
        {cropTab && !s.cornerFillOpen && s.cornerFillUndo ? <RemovedChip label="Ecken gefüllt" onUndo={s.cornerFillUndo} /> : null}
        {cropTab && s.cornerFillOpen && s.cornerFillNotice ? (
          <TrimBadge label={s.cornerFillNotice} announce />
        ) : cropTab && s.cropTool === 'turn' && s.horizon.notice && !s.cornerFillOpen ? (
          <TrimBadge label={s.horizon.notice} announce />
        ) : formatTab && (help.flash ?? s.subjectLabel) ? (
          <TrimBadge label={help.flash ?? s.subjectLabel ?? ''} aboveControls={s.canBackToVideo} announce />
        ) : cropTab && s.cropNotice ? (
          <TrimBadge label={`Rand entfernt · ${s.cropNotice} px`} aboveControls={s.canBackToVideo} announce />
        ) : formatTab && tapFrame.label ? <TrimBadge label={tapFrame.label} aboveControls={s.canBackToVideo} /> : null}
        {s.mode === 'sound' && !isAnimated && soundLabel ? <TrimBadge label={soundLabel} aboveControls={s.canBackToVideo} /> : null}
        {s.mode === 'trim' && isAnimated ? (
          <TrimBadge
            label={
              s.trimFine
                ? `Bild ${frameNumber(s.trimFine === 'start' ? s.trimStartMs : s.trimEndMs)} · ${formatTime(
                    s.trimFine === 'start' ? s.trimStartMs : s.trimEndMs,
                    2
                  )}`
                : `${autoLoop ? 'Auto · 1 Schleife · ' : ''}${formatTime(s.trimStartMs, 1)} – ${formatTime(s.trimEndMs, 1)} · ${formatSeconds(s.timing.totalMs)}`
            }
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: { flex: 1 },
  canvasWrap: {
    flex: 1,
    paddingHorizontal: Space.lg,
    paddingTop: Space.xs,
    paddingBottom: Space.lg,
  },
});
