import type { StickerPackInfo } from '../../types';
import { PreviewExportModal } from '../PreviewExportModal';
import type { EditorSettings } from './useEditorSettings';
import type { StickerExport } from './useStickerExport';

interface EditorExportModalProps {
  s: EditorSettings;
  ex: StickerExport;
  packs: StickerPackInfo[];
  exportAnimated: boolean;
  onCreatePack: (name: string, animated: boolean) => Promise<void>;
  onOpenWhatsApp: () => void;
  onActivatePack: (packId: string) => Promise<boolean>;
  onHome: () => void;
  /** Closes the editor and opens this pack on the Packs tab. */
  onOpenPack: (packId: string) => void;
}

/** The 512×512 preview and save sheet of the editor, wired to the export state. */
export function EditorExportModal({
  s,
  ex,
  packs,
  exportAnimated,
  onCreatePack,
  onOpenWhatsApp,
  onActivatePack,
  onHome,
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
      packs={packs}
      selectedPackId={ex.selectedPackId}
      selectedEmoji={ex.selectedEmoji}
      suggestedEmojis={ex.suggestedEmojis}
      saving={ex.saving}
      saveResult={ex.saveResult}
      canDeleteOriginal={ex.canDeleteOriginal}
      originalDeleted={ex.originalDeleted}
      onSelectPack={ex.setSelectedPackId}
      onCreatePack={async (name, animated) => {
        await onCreatePack(name, animated);
      }}
      onSelectEmoji={ex.setSelectedEmoji}
      onBackToEdit={ex.closePreview}
      onSave={ex.saveSticker}
      onCancelSave={ex.cancelSave}
      fullPack={ex.fullPack}
      followUpPackName={ex.followUpPackName}
      onReplaceInFullPack={ex.replaceAndSave}
      onNewPackFromFull={ex.newPackAndSave}
      onCloseFullPack={ex.closeFullPack}
      tooLargeKb={ex.tooLargeKb}
      playbackMs={(s.trimEndMs - s.trimStartMs) / s.speedMultiplier}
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
      onDoneOpenPack={(packId) => {
        ex.closePreview();
        onOpenPack(packId);
      }}
    />
  );
}
