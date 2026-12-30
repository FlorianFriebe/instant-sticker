import type { LoadedMedia } from '../../types';
import { CornerFillTools } from './crop/CornerFillTools';
import { CORNER_FILL_NAMES } from './crop/cornerFillMath';
import { CropTools } from './crop/CropTools';
import { CutoutTools } from './cutout/CutoutTools';
import { FrameCutoutPreviewPage, useCutoutPlayback } from './cutout/FrameCutoutPreviewPage';
import { FrameCutoutTools } from './cutout/FrameCutoutTools';
import { LayerPanel } from './text/LayerPanel';
import { LookTools } from './look/LookTools';
import { TrimTools } from './trim/TrimTools';
import { playsOnce } from './trim/playbackMath';
import type { LoopSearch } from './trim/useAutoLoop';
import type { StickerSound } from './sound/useStickerSound';
import { StillSoundTools } from './sound/StillSoundTools';
import { useCornerOwn } from './crop/useCornerOwn';
import type { EditorSettings } from './useEditorSettings';

interface EditorToolPanelsProps {
  s: EditorSettings;
  /** The photo as edited (after "Drehen" a turned copy). */
  media: LoadedMedia;
  isAnimated: boolean;
  /** Started as "Nur Text": no turning. */
  textOnly: boolean;
  /** The sticker's sound (#344). */
  sound: StickerSound;
  loops: LoopSearch;
}

/** The tools of the active editor tab, shown inside the ToolSheet. */
export function EditorToolPanels({ s, media, isAnimated, textOnly, sound, loops }: EditorToolPanelsProps) {
  const art = s.art;
  const cornerOwn = useCornerOwn();
  const cutoutPlayback = useCutoutPlayback(media, s.styleConfig);
  return (
    <>
      {s.mode === 'crop' && s.cornerFillOpen && <CornerFillTools value={s.cornerFill} onChange={s.changeCornerFill}
        onDone={s.doneCornerFill} edgeColor={s.cornerFound?.edgeColor ?? '#FFFFFF'}
        recentColors={s.recentColors} onRememberColor={s.rememberColor} />}
      {s.mode === 'crop' && !s.cornerFillOpen && (
        <CropTools
          tool={s.cropTool}
          onSelectTool={s.setCropTool}
          cornerFillActive={s.cornerFill.mode !== 'off'}
          cornerFillName={s.cornerFill.mode !== 'off' ? CORNER_FILL_NAMES[s.cornerFill.mode] : null}
          onOpenCornerFill={s.openCornerFill}
          aspectLock={s.aspectLock}
          unlockedCropMode={s.unlockedCropMode}
          onSelectAspect={s.selectAspect}
          onAutoCrop={s.runSmartAutoCrop}
          autoStates={s.gifArea === null ? undefined : { count: s.gifAreas.length, index: s.gifArea }}
          onSubjectCrop={s.runSubjectCrop}
          inset={s.cropInset}
          help={s.cropHelp}
          onApplyPreset={s.applyCropPreset}
          cornerRadiusRatio={s.cornerRadiusRatio}
          cornerRadii={s.rounding.radii}
          onChangeCorner={s.rounding.update}
          cornerOwn={cornerOwn.own}
          onFollowCornerOwn={cornerOwn.follow}
          onSaveCornerOwn={cornerOwn.save}
          borderKind={s.borderKind}
          onChangeBorderKind={s.setBorderKind}
          borderGapPx={s.borderGapPx}
          onChangeBorderGap={s.setBorderGapPx}
          borderWidthPx={s.borderWidthPx}
          onChangeBorderWidth={s.setBorderWidthPx}
          borderColor={s.borderColor}
          onSelectBorderColor={s.selectBorderColor}
          recentColors={s.recentColors}
          onRememberColor={s.rememberColor}
          turn={
            isAnimated || textOnly
              ? null
              : { orientation: s.orientation, busy: s.orienting, onTurn: s.turn, onTurnLeft: s.turnLeft, onFlip: s.flip, onMirror: s.mirror, tilt: s.tilt, horizon: s.horizon }
          }
        />
      )}

      {s.mode === 'text' && <LayerPanel s={s} />}

      {s.mode === 'look' && (
        <LookTools
          look={art.look}
          onChange={art.updateLook}
          tab={art.lookTab}
          onSelectTab={art.setLookTab}
          thumbUri={media.kind === 'video' ? (s.timelineThumbs[0] ?? null) : media.uri}
        />
      )}


      {s.mode === 'cutout' && s.cutout.available && (
        <CutoutTools cutout={s.cutout} recentColors={s.recentColors} onRememberColor={s.rememberColor} />
      )}

      {s.mode === 'cutout' && isAnimated && (
        <FrameCutoutTools
          on={art.frameCutout}
          onToggle={s.frameCutout.toggle}
          options={art.frameCutoutOptions}
          onOptions={art.updateFrameCutout}
          onPreview={() => void cutoutPlayback.open()}
          ready={s.frameCutout.preview !== null}
          outlinePx={art.frameOutlinePx}
          onChangeOutline={art.setFrameOutlinePx}
          outlineColor={art.frameOutlineColor}
          onSelectOutlineColor={art.setFrameOutlineColor}
          background={art.frameBackground}
          onSelectBackground={art.setFrameBackground}
          recentColors={s.recentColors}
          onRememberColor={s.rememberColor}
          working={s.frameCutout.working}
          onPeek={s.cutout.setShowOriginal}
        />
      )}

      {s.mode === 'cutout' && isAnimated && <FrameCutoutPreviewPage preview={cutoutPlayback} once={playsOnce(s.playback)} />}

      {s.mode === 'trim' && isAnimated && <TrimPanel s={s} media={media} sound={sound} loops={loops} />}
      {s.mode === 'sound' && !isAnimated && <StillSoundTools sound={sound} />}
    </>
  );
}

/** Connects "Trimmen" to the editor's settings. */
function TrimPanel({ s, media, sound, loops }: { s: EditorSettings; media: LoadedMedia; sound: StickerSound; loops: LoopSearch }) {
  return (
    <TrimTools
      media={media}
      durationMs={media.durationMs}
      trimStartMs={s.trimStartMs}
      trimEndMs={s.trimEndMs}
      playheadMs={s.playheadMs}
      thumbnails={s.timelineThumbs}
      onChangeRange={s.setTrimRange}
      onScrubChange={s.setScrubMs}
      speedMultiplier={s.speedMultiplier}
      meanSpeed={s.timing.speed}
      tempoPoints={s.tempoPoints}
      onTempoPoints={s.setTempoPoints}
      onSelectSpeed={s.setSpeedMultiplier}
      playback={s.playback}
      reverse={s.reverse}
      onChangeRun={(run) => { s.setPlayback(run.playback); s.setReverse(run.reverse); }}
      fine={s.trimFine}
      onFineChange={s.setTrimFine}
      parkedMs={s.parkedMs}
      onPark={s.setParkedMs}
      onMakeStill={s.makeStill}
      stillBusy={s.orienting}
      sound={sound}
      loops={loops}
    />
  );
}
