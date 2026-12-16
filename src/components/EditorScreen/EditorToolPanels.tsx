import { useState } from 'react';
import type { LoadedMedia } from '../../types';
import { CropTools } from './crop/CropTools';
import { CutoutTools } from './cutout/CutoutTools';
import { FrameCutoutTools } from './cutout/FrameCutoutTools';
import { LayerPanel } from './text/LayerPanel';
import { LookTools } from './look/LookTools';
import { TrimTools } from './trim/TrimTools';
import { FramesPanel } from './trim/FramesPanel';
import { useFrameStrip } from './trim/useFrameStrip';
import { useStackedTabs, useToolCards } from '../ui/controlSize';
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
  const [frameStatus, setFrameStatus] = useState<string | null>(null);
  return (
    <>
      {s.mode === 'crop' && (
        <CropTools
          tool={s.cropTool}
          onSelectTool={s.setCropTool}
          aspectLock={s.aspectLock}
          crop={s.crop}
          customAspect={s.customAspect}
          onChangeCustomAspect={s.setCustomAspect}
          onSelectAspect={s.selectAspect}
          onAutoCrop={s.runSmartAutoCrop}
          onApplyPreset={s.applyCropPreset}
          cornerRadiusRatio={s.cornerRadiusRatio}
          onChangeCorner={s.setCornerRadiusRatio}
          cornerOwn={cornerOwn.own}
          onFollowCornerOwn={cornerOwn.follow}
          onSaveCornerOwn={cornerOwn.save}
          borderWidthPx={s.borderWidthPx}
          onChangeBorderWidth={s.setBorderWidthPx}
          borderColor={s.borderColor}
          onSelectBorderColor={s.selectBorderColor}
          recentColors={s.recentColors}
          onRememberColor={s.rememberColor}
          turn={
            isAnimated || textOnly
              ? null
              : { orientation: s.orientation, busy: s.orienting, onTurn: s.turn, onMirror: s.mirror, tilt: s.tilt }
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
          onToggle={art.setFrameCutout}
          outlinePx={art.frameOutlinePx}
          onChangeOutline={art.setFrameOutlinePx}
          outlineColor={art.frameOutlineColor}
          onSelectOutlineColor={art.setFrameOutlineColor}
          background={art.frameBackground}
          onSelectBackground={art.setFrameBackground}
          recentColors={s.recentColors}
          onRememberColor={s.rememberColor}
          working={s.frameCutout.working}
          error={s.frameCutout.error}
          onPeek={s.cutout.setShowOriginal}
        />
      )}

      {s.mode === 'trim' && isAnimated && (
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
          framesPanel={<TrimFrames s={s} media={media} onStatus={setFrameStatus} />}
          frameStatus={frameStatus}
        />
      )}
    </>
  );
}

/** "Trimmen → Frames": reads the frames while that tab is open; a chosen frame parks the video there. */
function TrimFrames({ s, media, onStatus }: { s: EditorSettings; media: LoadedMedia; onStatus: (status: string | null) => void }) {
  // Without sub-tabs (tablet) the frames are always on screen.
  const stacked = useStackedTabs();
  const cards = useToolCards();
  const shown = s.trimTab === 'frames' || stacked || cards;
  const frames = useFrameStrip(media.uri, media.kind, s.trimStartMs, s.trimEndMs, shown);
  return (
    <FramesPanel
      frames={frames}
      drops={s.frameEdits.drops}
      factors={s.frameEdits.factors}
      onToggleDrop={s.frameEdits.toggleDrop}
      onSetFactor={s.frameEdits.setFactor}
      onShow={s.setParkedMs}
      onMakeStill={s.makeStill}
      stillBusy={s.orienting}
      stillFrameMs={s.stillFrameMs}
      onStatus={onStatus}
    />
  );
}
