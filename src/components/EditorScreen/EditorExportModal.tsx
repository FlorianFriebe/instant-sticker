import type { WindowRect } from '../../motion';
import type { CreateStickerResult, StickerPackInfo } from '../../types';
import { PreviewExportModal } from '../PreviewExportModal';
import type { EditorSettings } from './useEditorSettings';
import type { StickerExport } from './useStickerExport';

interface EditorExportModalProps {
  s: EditorSettings;
  ex: StickerExport;
  packs: StickerPackInfo[];
  exportAnimated: boolean;
  /** Saving leaves the old sticker where it is. */
  addsVersion: boolean;
  onOpenWhatsApp: () => void;
  onActivatePack: (packId: string) => Promise<boolean>;
  onHome: () => void;
  /** See EditorScreen. */
  onRevealHome?: () => void;
  /** See EditorScreen. */
  onRevealPack: (result: CreateStickerResult) => Promise<WindowRect | null>;
  onOpenPack: () => void;
}

/** The 512×512 preview and save flow of the editor, wired to the export state. */
export function EditorExportModal({
  s,
  ex,
  packs,
  exportAnimated,
  addsVersion,
  onOpenWhatsApp,
  onActivatePack,
  onHome,
  onRevealHome,
  onRevealPack,
  onOpenPack,
}: EditorExportModalProps) {
  return (
    <PreviewExportModal
      visible={ex.previewOpen}
      previewFrames={ex.previewFrames}
      playback={s.playback}
      previewFrameDurationMs={ex.previewFrameDurationMs}
      previewFrameDurationsMs={ex.previewFrameDurationsMs}
      loadingPreview={ex.loadingPreview}
      isAnimated={exportAnimated}
      addsVersion={addsVersion}
      packs={packs}
      target={ex.target}
      suggestedPackId={ex.suggestedPackId}
      ownPackId={ex.ownPackId}
      savingInto={ex.savingInto}
      selectedEmoji={ex.selectedEmoji}
      suggestedEmojis={ex.suggestedEmojis}
      saving={ex.saving}
      saveResult={ex.saveResult}
      canDeleteOriginal={ex.canDeleteOriginal}
      originalDeleted={ex.originalDeleted}
      onPickPack={ex.pickPack}
      onCreatePack={ex.addPack}
      onSelectEmoji={ex.setSelectedEmoji}
      onBackToEdit={ex.closePreview}
      onSave={ex.saveSticker}
      onReplace={ex.replaceAndSave}
      onCancelSave={ex.cancelSave}
      tooLargeKb={ex.tooLargeKb}
      playbackMs={s.timing.totalMs}
      onShorten={(ratio) => {
        const length = Math.round((s.trimEndMs - s.trimStartMs) * ratio);
        s.setTrimRange(s.trimStartMs, s.trimStartMs + length);
        ex.closeTooLarge();
        ex.closePreview();
        s.setMode('trim');
      }}
      onTrimManually={() => {
        ex.closeTooLarge();
        ex.closePreview();
        s.setMode('trim');
      }}
      onCloseTooLarge={ex.closeTooLarge}
      whatsAppMissing={ex.whatsAppMissing}
      onCloseWhatsAppMissing={ex.closeWhatsAppMissing}
      onDeleteOriginal={ex.deleteOriginal}
      onOpenWhatsApp={onOpenWhatsApp}
      onActivatePack={onActivatePack}
      onDoneHome={() => {
        ex.closePreview();
        onHome();
      }}
      onRevealHome={onRevealHome}
      onRevealPack={onRevealPack}
      onDoneOpenPack={() => {
        ex.closePreview();
        onOpenPack();
      }}
    />
  );
}
