/** "Fertig" in the editor: choose a pack, watch the sticker being made, pass it on, all on one screen (#426). */
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useTheme } from '../../ThemeContext';
import { showDialog } from '../ui/appDialog';
import { PageModal } from '../ui/PageModal';
import { WhatsAppMissingDialog } from '../WhatsAppMissingDialog';
import { DiscardDialog } from './DiscardDialog';
import { PreviewStatusBackdrop } from './PreviewHeader';
import { SaveFlow, type SaveFlowProps } from './SaveFlow';
import { TooLargeOverlay } from './TooLargeOverlay';

interface PreviewExportModalProps extends Omit<SaveFlowProps, 'replacing' | 'onReplacing' | 'onAskHome'> {
  visible: boolean;
  onBackToEdit: () => void;
  /** "Zu groß": size in KB, current playback length and the two fixes. */
  tooLargeKb: number | null;
  playbackMs: number;
  onShorten: (ratio: number) => void;
  onTrimManually: () => void;
  onCloseTooLarge: () => void;
  whatsAppMissing: boolean;
  onCloseWhatsAppMissing: () => void;
}

/** Back never stops a running sticker by accident. */
function askCancel(onCancel: () => void) {
  showDialog({
    title: 'Erstellen abbrechen?',
    message: 'Der Sticker wird dann nicht gespeichert.',
    buttons: [
      { label: 'Weiter erstellen', kind: 'secondary' },
      { label: 'Abbrechen', kind: 'danger', onPress: onCancel },
    ],
  });
}

export const PreviewExportModal: React.FC<PreviewExportModalProps> = ({
  visible,
  onBackToEdit,
  tooLargeKb,
  playbackMs,
  onShorten,
  onTrimManually,
  onCloseTooLarge,
  whatsAppMissing,
  onCloseWhatsAppMissing,
  onDoneHome,
  onDoneOpenPack,
  ...flow
}) => {
  const { colors } = useTheme();
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [replacing, setReplacing] = useState(false);
  // "Home" / "Zum Pack": the page empties first, then the editor closes a frame later.
  // Closing the modal with its content still in place left a grey ghost on screen.
  const [leaving, setLeaving] = useState(false);
  const leave = (go: () => void) => {
    setLeaving(true);
    requestAnimationFrame(go);
  };
  const creating = flow.saving && !flow.saveResult;

  const back = () => {
    if (tooLargeKb !== null) onCloseTooLarge();
    else if (creating) askCancel(flow.onCancelSave);
    else if (replacing && !flow.saveResult) setReplacing(false);
    else {
      setReplacing(false);
      onBackToEdit();
    }
  };

  return (
    <PageModal visible={visible} onRequestClose={leaving ? undefined : back}>
      <SafeAreaProvider>
        <GestureHandlerRootView style={[styles.root, { backgroundColor: colors.bg }]}>
          <PreviewStatusBackdrop />
          {!leaving && (
            <>
              <SaveFlow
                {...flow}
                visible={visible}
                replacing={replacing}
                onReplacing={setReplacing}
                onBack={back}
                onAskHome={() => setConfirmDiscard(true)}
                onDoneHome={() => leave(onDoneHome)}
                onDoneOpenPack={(packId) => leave(() => onDoneOpenPack(packId))}
              />
              {tooLargeKb !== null && !flow.saving && (
                <TooLargeOverlay
                  sizeKb={tooLargeKb}
                  durationMs={playbackMs}
                  onShorten={onShorten}
                  onTrimManually={onTrimManually}
                  onClose={onCloseTooLarge}
                />
              )}
              <WhatsAppMissingDialog visible={whatsAppMissing} onClose={onCloseWhatsAppMissing} />
              <DiscardDialog
                visible={confirmDiscard}
                onCancel={() => setConfirmDiscard(false)}
                onDiscard={() => {
                  setConfirmDiscard(false);
                  leave(onDoneHome);
                }}
              />
            </>
          )}
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </PageModal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
});
