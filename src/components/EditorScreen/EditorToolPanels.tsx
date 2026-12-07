import type { LoadedMedia } from '../../types';
import { CropTools } from './crop/CropTools';
import { CutoutTools } from './cutout/CutoutTools';
import { FrameCutoutTools } from './cutout/FrameCutoutTools';
import { LayerTools } from './text/LayerTools';
import { LookTools } from './look/LookTools';
import { PenTools } from './text/PenTools';
import { StickerSearch } from './text/StickerSearch';
import { TextTools } from './text/TextTools';
import { TrimTools } from './trim/TrimTools';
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
  const texts = s.memeTexts;
  const art = s.art;
  const cornerOwn = useCornerOwn();
  const cropAspect = (s.crop.width * media.width) / Math.max(1, s.crop.height * media.height);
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
              : { orientation: s.orientation, busy: s.orienting, onTurn: s.turn, onMirror: s.mirror }
          }
        />
      )}

      {s.mode === 'text' && (
        <LayerTools
          tab={art.layerTab}
          onSelectTab={art.setLayerTab}
          text={
            <TextTools
              texts={texts.texts}
              selectedId={texts.selectedId}
              canAdd={texts.canAdd}
              onAdd={texts.add}
              onSelect={texts.select}
              onEdit={texts.edit}
              onRemove={texts.remove}
              tab={s.textTab}
              onSelectTab={s.setTextTab}
              textStyle={texts.activeStyle}
              onChangeTextStyle={texts.updateStyle}
              recentColors={s.recentColors}
              onRememberColor={s.rememberColor}
              stillSource={!isAnimated}
              aspect={cropAspect}
              onChangeBox={texts.setBox}
              onToggleLock={texts.toggleLock}
            />
          }
          pen={
            <PenTools
              penColor={art.penColor}
              onSelectPenColor={art.setPenColor}
              penSize={art.penSize}
              onChangePenSize={art.setPenSize}
              strokeCount={art.strokes.length}
              onRemoveLast={art.removeLastStroke}
              onClear={art.clearStrokes}
              recentColors={s.recentColors}
              onRememberColor={s.rememberColor}
            />
          }
          sticker={<StickerSearch canAdd={texts.canAdd} onAdd={texts.addEmoji} />}
        />
      )}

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
          tab={s.trimTab}
          onSelectTab={s.setTrimTab}
          fine={s.trimFine}
          onFineChange={s.setTrimFine}
          parkedMs={s.parkedMs}
          onPark={s.setParkedMs}
          canPlay={media.kind === 'video'}
          onMakeStill={s.makeStill}
          stillBusy={s.orienting}
        />
      )}
    </>
  );
}
