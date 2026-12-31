/** "Fertig" in the editor: choose a pack, watch the sticker being made, pass it on, all on one screen (#426). */
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { WindowRect } from '../../motion';
import { useTheme } from '../../ThemeContext';
import type { CreateStickerResult } from '../../types';
import { showDialog } from '../ui/appDialog';
import { PageModal } from '../ui/PageModal';
import { WhatsAppMissingDialog } from '../WhatsAppMissingDialog';
import { DiscardDialog } from './DiscardDialog';
import { PreviewStatusBackdrop } from './PreviewHeader';
import { SaveFlow, type SaveFlowProps } from './SaveFlow';
import { TooLargeOverlay } from './TooLargeOverlay';
import { useFlowExit } from './useFlowExit';

interface PreviewExportModalProps extends Omit<SaveFlowProps, 'replacing' | 'onReplacing' | 'onAskHome' | 'onOpenPack' | 'exit'> {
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
  /** "Zum Pack": brings up the pack page underneath, resolves with the new sticker's place on it. */
  /** Brings up the main screen behind this flow. */
  onRevealHome?: () => void;
  onRevealPack: (result: CreateStickerResult) => Promise<WindowRect | null>;
  /** The sticker has landed: closes the editor. */
  onDoneOpenPack: () => void;
}

/** Back never stops a running sticker by accident. */
function askCancel(onCancel: () => void) {
  showDialog({
    title: 'Erstellen abbrechen?',
    message: 'Der Sticker wird dann nicht gespeichert.',
    buttons: [
      { label: 'Weiter erstellen', kind: 'secondary' },
      { label: 'Erstellen abbrechen', kind: 'danger', onPress: onCancel },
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
  onRevealHome = () => {},
  onRevealPack,
  onDoneOpenPack,
  ...flow
}) => {
  const { colors } = useTheme();
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [replacing, setReplacing] = useState(false);
  // The page empties first, then the editor closes a frame later.
  // Closing the modal with its content still in place left a grey ghost on screen.
  const [leaving, setLeaving] = useState(false);
  const leave = (go: () => void) => {
    setLeaving(true);
    requestAnimationFrame(go);
  };
  const { exit, start: openPack, startPlain } = useFlowExit(
    async () => (flow.saveResult ? onRevealPack(flow.saveResult) : null),
    () => leave(onDoneOpenPack)
  );
  const { progress } = exit;
  const goHome = () => void startPlain(onRevealHome, () => leave(onDoneHome));
  const ground = useAnimatedStyle(() => ({ opacity: 1 - progress.get() }));
  const creating = flow.saving && !flow.saveResult;

  const back = () => {
    if (tooLargeKb !== null) onCloseTooLarge();
    else if (creating) askCancel(flow.onCancelSave);
    else if (replacing && !flow.saveResult) setReplacing(false);
    else {
      setReplacing(false);
      // Without its picture the editor could not make the sticker again.
      if (flow.saveResult && flow.originalDeleted) goHome();
      else onBackToEdit();
    }
  };

  return (
    <PageModal visible={visible} keepStatusBar onRequestClose={leaving || exit.active ? undefined : back}>
      <SafeAreaProvider>
        <GestureHandlerRootView style={styles.root} pointerEvents={exit.active ? 'none' : 'auto'}>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }, ground]}>
            <PreviewStatusBackdrop />
          </Animated.View>
          {!leaving && (
            <>
              <SaveFlow
                {...flow}
                visible={visible}
                replacing={replacing}
                onReplacing={setReplacing}
                onBack={back}
                onAskHome={() => setConfirmDiscard(true)}
                onDoneHome={goHome}
                onOpenPack={() => void openPack()}
                exit={exit}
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
                  goHome();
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
