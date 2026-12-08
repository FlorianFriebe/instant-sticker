import type { LoadedMedia } from "../../types";
import { CropTools } from "./crop/CropTools";
import { CutoutTools } from "./cutout/CutoutTools";
import { FrameCutoutTools } from "./cutout/FrameCutoutTools";
import { LayerPanel } from "./text/LayerPanel";
import { LookTools } from "./look/LookTools";
import { TrimTools } from "./trim/TrimTools";
import { useCornerOwn } from "./crop/useCornerOwn";
import type { EditorSettings } from "./useEditorSettings";

interface EditorToolPanelsProps {
  s: EditorSettings;
  /** The photo as edited (after "Drehen" a turned copy). */
  media: LoadedMedia;
  isAnimated: boolean;
  /** Started as "Nur Text": no turning. */
  textOnly: boolean;
}

/** The tools of the active editor tab, shown inside the ToolSheet. */
export function EditorToolPanels({
  s,
  media,
  isAnimated,
  textOnly,
}: EditorToolPanelsProps) {
  const art = s.art;
  const cornerOwn = useCornerOwn();
  return (
    <>
      {s.mode === "crop" && (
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
              : {
                  orientation: s.orientation,
                  busy: s.orienting,
                  onTurn: s.turn,
                  onMirror: s.mirror,
                }
          }
        />
      )}

      {s.mode === "text" && <LayerPanel s={s} stillSource={!isAnimated} />}

      {s.mode === "look" && (
        <LookTools
          look={art.look}
          onChange={art.updateLook}
          tab={art.lookTab}
          onSelectTab={art.setLookTab}
          thumbUri={
            media.kind === "video" ? (s.timelineThumbs[0] ?? null) : media.uri
          }
        />
      )}

      {s.mode === "cutout" && s.cutout.available && (
        <CutoutTools
          cutout={s.cutout}
          recentColors={s.recentColors}
          onRememberColor={s.rememberColor}
        />
      )}

      {s.mode === "cutout" && isAnimated && (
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

      {s.mode === "trim" && isAnimated && (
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
          tab={s.trimTab}
          onSelectTab={s.setTrimTab}
          fine={s.trimFine}
          onFineChange={s.setTrimFine}
          parkedMs={s.parkedMs}
          onPark={s.setParkedMs}
          canPlay={media.kind === "video"}
          onMakeStill={s.makeStill}
          stillBusy={s.orienting}
        />
      )}
    </>
  );
}
