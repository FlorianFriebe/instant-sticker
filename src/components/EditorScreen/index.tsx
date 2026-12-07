/** Sticker editor screen: canvas, tool sheet with the tabs and the "Weiter" export flow. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import type { LoadedMedia, StickerPackInfo } from '../../types';
import { DiscardDialog } from '../PreviewExportModal/DiscardDialog';
import { EditorCanvas } from './EditorCanvas';
import { EditorExportModal } from './EditorExportModal';
import { editorModes, hasMovingText, type EditorMode } from './editorOptions';
import { EditorToolPanels } from './EditorToolPanels';
import { EditorTopBar } from './EditorTopBar';
import { MyStyleOverlays } from './myStyle/MyStyleOverlays';
import { TextEditBar } from './text/TextEditBar';
import { ToolSheet } from './ToolSheet';
import { useEditorBack } from './useEditorBack';
import { useAutoLoop } from './trim/useAutoLoop';
import { useEditorSettings } from './useEditorSettings';
import { useStickerExport } from './useStickerExport';
import { useToolSheet } from './useToolSheet';
import { useTabDirection } from '../../motion';

/** Left-to-right order of all editor tabs, for the slide direction. */
const MODE_ORDER: EditorMode[] = ['crop', 'text', 'look', 'cutout', 'trim'];

interface EditorScreenProps {
  media: LoadedMedia;
  packs: StickerPackInfo[];
  onBack: () => void;
  /** Leaves the editor to the main screen ("Home" after saving). */
  onHome: () => void;
  /** Closes the editor and opens this pack on the Packs tab. */
  onOpenPack: (packId: string) => void;
  /** Pack chosen when the editor was opened from a pack's "+ Neu" tile. */
  preferredPackId?: string | null;
  onPacksUpdated: () => Promise<void>;
  onCreatePack: (name: string, animated: boolean) => Promise<void>;
  onOpenWhatsApp: () => void;
  /** Opens WhatsApp's "add / update pack" dialog for this pack. */
  /** Resolves true once WhatsApp confirms the pack. */
  onActivatePack: (packId: string) => Promise<boolean>;
}

export const EditorScreen: React.FC<EditorScreenProps> = ({
  media: original,
  packs,
  onBack,
  onHome,
  onOpenPack,
  preferredPackId,
  onPacksUpdated,
  onCreatePack,
  onOpenWhatsApp,
  onActivatePack,
}) => {
  const { colors } = useTheme();
  const s = useEditorSettings(original);
  // The photo as edited: after "Drehen" a turned copy of the original.
  const media = s.source;
  // A moving text ("Text → Effekt") makes even a photo an animated sticker.
  const exportAnimated = s.isAnimated || hasMovingText(s.memeTexts.texts);
  const isAnimated = s.isAnimated;
  const autoLoop = useAutoLoop(s, original);
  const ex = useStickerExport({
    media,
    originalUri: original.uri,
    packs,
    isAnimated: exportAnimated,
    styleConfig: s.styleConfig,
    onPacksUpdated,
    preferredPackId,
  });

  const sheet = useToolSheet();
  const toolDirection = useTabDirection(MODE_ORDER, s.mode);

  const texts = s.memeTexts;
  const editingIndex = texts.texts.findIndex((t) => t.id === texts.editingId);
  const editingItem = editingIndex >= 0 ? texts.texts[editingIndex] : null;
  const art = s.art;
  const back = useEditorBack(editingItem != null, texts.finishEditing, onBack);

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <EditorTopBar
        onBack={onBack}
        onDone={ex.openPreview}
        canUndo={s.history.canUndo}
        canRedo={s.history.canRedo}
        onUndo={s.history.undo}
        onRedo={s.history.redo}
        onStyle={s.myStyle.openMenu}
      />

      <EditorCanvas
        s={s}
        media={media}
        isAnimated={isAnimated}
        paused={ex.previewOpen}
        reservedBottom={sheet.reservedBottom}
        autoLoop={autoLoop != null}
      />

      <ToolSheet
        mode={s.mode}
        onSelectMode={s.setMode}
        modes={editorModes(isAnimated, original.textOnly === true)}
        collapsed={sheet.collapsed}
        onToggle={sheet.toggle}
        onExpand={sheet.expand}
        drag={sheet.drag}
        sheetStyle={sheet.sheetStyle}
        toolsStyle={sheet.toolsStyle}
        onSheetHeight={sheet.onSheetHeight}
        onToolsHeight={sheet.onToolsHeight}
        direction={toolDirection}
      >
        <EditorToolPanels s={s} media={media} isAnimated={isAnimated} textOnly={original.textOnly === true} />
      </ToolSheet>

      {s.mode === 'text' && art.layerTab === 'text' && editingItem ? (
        <TextEditBar
          key={editingItem.id}
          number={editingIndex + 1}
          value={editingItem.text}
          onChangeText={(t) => texts.setText(editingItem.id, t)}
          textStyle={editingItem.style}
          onChangeTextStyle={texts.updateStyle}
          onDone={texts.finishEditing}
        />
      ) : null}

      {/* Large 512x512 Preview & Export Sheet */}
      <MyStyleOverlays state={s.myStyle} recentColors={s.recentColors} onRememberColor={s.rememberColor} />
      <EditorExportModal
        s={s}
        ex={ex}
        packs={packs}
        exportAnimated={exportAnimated}
        onCreatePack={onCreatePack}
        onOpenWhatsApp={onOpenWhatsApp}
        onActivatePack={onActivatePack}
        onHome={onHome}
        onOpenPack={onOpenPack}
      />
      <DiscardDialog
        visible={back.confirmVisible}
        onCancel={back.cancel}
        onDiscard={back.discard}
        message="Der Editor wird geschlossen. Der Sticker wird nicht gespeichert."
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
