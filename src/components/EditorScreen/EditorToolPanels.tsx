import type { LoadedMedia } from '../../types';
import { CORNER_FILL_CHOICES, CornerFillTools } from './crop/CornerFillTools';
import { CropTools } from './crop/CropTools';
import { CutoutTools } from './cutout/CutoutTools';
import { FrameCutoutPreviewPage, useCutoutPlayback } from './cutout/FrameCutoutPreviewPage';
import { FrameCutoutTools } from './cutout/FrameCutoutTools';
import { LayerPanel } from './text/LayerPanel';
import { LookTools } from './look/LookTools';
import { TrimTools } from './trim/TrimTools';
import { useFrameSelection } from './trim/FramesPanel';
import { useFrameStrip } from './trim/useFrameStrip';
import { useCornerOwn } from './crop/useCornerOwn';
import type { EditorSettings } from './useEditorSettings';

interface EditorToolPanelsProps {
  s: EditorSettings;
  /** The photo as edited (after "Drehen" a turned copy). */
  media: LoadedMedia;
  isAnimated: boolean;
  /** Started as "Nur Text": no turning. */
  textOnly: boolean;
}

/** The tools of the active editor tab, shown inside the ToolSheet. */
export function EditorToolPanels({ s, media, isAnimated, textOnly }: EditorToolPanelsProps) {
  const art = s.art;
  const cornerOwn = useCornerOwn();
  const cutoutPlayback = useCutoutPlayback(media, s.styleConfig);
  return (
    <>
      {s.mode === 'crop' && s.cornerFillOpen && <CornerFillTools value={s.cornerFill} onChange={(value) => {
        if (value.mode !== s.cornerFill.mode) s.setCornerFillNotice(CORNER_FILL_CHOICES.find((c) => c.mode === value.mode)?.label ?? null);
        s.setCornerFill(value);
        if (value.mode !== 'off') s.rounding.update(value.corners, 0);
      }} onDone={() => s.setCornerFillOpen(false)} suggestions={s.cornerRepairPreview?.colors ?? []} recentColors={s.recentColors} onRememberColor={s.rememberColor} />}
      {s.mode === 'crop' && !s.cornerFillOpen && (
        <CropTools
          tool={s.cropTool}
          onSelectTool={s.setCropTool}
          cornerFillActive={s.cornerFill.mode !== 'off'}
          onOpenCornerFill={s.openCornerFill}
          aspectLock={s.aspectLock}
          unlockedCropMode={s.unlockedCropMode}
          onSelectAspect={s.selectAspect}
          onAutoCrop={s.runSmartAutoCrop}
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
              : { orientation: s.orientation, busy: s.orienting, onTurn: s.turn, onTurnLeft: s.turnLeft, onFlip: s.flip, onMirror: s.mirror, tilt: s.tilt, horizon: s.horizon, onCorners: s.setTiltCorners }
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

      {s.mode === 'cutout' && isAnimated && <FrameCutoutPreviewPage preview={cutoutPlayback} once={s.playback === 'once'} />}

      {s.mode === 'trim' && isAnimated && <TrimPanel s={s} media={media} />}
    </>
  );
}

/** Loads editable frames only for the Frames tab and gives the timeline access to the selection. */
function TrimPanel({ s, media }: { s: EditorSettings; media: LoadedMedia }) {
  const frames = useFrameStrip(media.uri, media.kind, s.trimStartMs, s.trimEndMs, s.trimTab === 'frames');
  const selection = useFrameSelection({
    frames,
    drops: s.frameEdits.drops,
    factors: s.frameEdits.factors,
    onToggleDrop: s.frameEdits.toggleDrop,
    onSetFactor: s.frameEdits.setFactor,
    onShow: s.setParkedMs,
    onMakeStill: s.makeStill,
    stillBusy: s.orienting,
    stillFrameMs: s.stillFrameMs,
  });
  return (
    <TrimTools
      durationMs={media.durationMs}
      trimStartMs={s.trimStartMs}
      trimEndMs={s.trimEndMs}
      playheadMs={s.playheadMs}
      thumbnails={s.timelineThumbs}
      onChangeRange={s.setTrimRange}
      onScrubChange={s.setScrubMs}
      speedMultiplier={s.speedMultiplier}
      onSelectSpeed={s.setSpeedMultiplier}
      playback={s.playback}
      onSelectPlayback={s.setPlayback}
      reverse={s.reverse}
      onSelectReverse={s.setReverse}
      tab={s.trimTab}
      onSelectTab={s.setTrimTab}
      fine={s.trimFine}
      onFineChange={s.setTrimFine}
      parkedMs={s.parkedMs}
      onPark={s.setParkedMs}
      frameSelection={selection}
    />
  );
}
