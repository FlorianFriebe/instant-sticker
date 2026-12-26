/** The one screen of the save flow: sticker, dot matrix and the card with its steps. */
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { Space } from '../../theme';
import type { CreateStickerResult, Playback, StickerPackInfo } from '../../types';
import { playsOnce } from '../EditorScreen/trim/playbackMath';
import type { SavingInto } from '../EditorScreen/useStickerExport';
import { ChoosePanel } from './ChoosePanel';
import { CreatingPanel } from './CreatingPanel';
import { DotMatrix } from './DotMatrix';
import { FlowCard, FlowPanel } from './FlowCard';
import { FlowNotice } from './FlowNotice';
import { FlowSticker } from './FlowSticker';
import { OriginalPill } from './OriginalPill';
import { PackLine } from './PackLine';
import { MAX_STICKERS_PER_PACK } from './packLimits';
import { PreviewHeader } from './PreviewHeader';
import { ReplacePanel } from './ReplacePanel';
import { SavedPanel } from './SavedPanel';
import { packMosaic } from './saveFlowLayout';
import type { SaveTarget } from './targetPack';
import { useFlowArea } from './useFlowArea';
import type { FlowExit } from './useFlowExit';
import { useFrameLoop } from './useFrameLoop';
import { useSaveFlow } from './useSaveFlow';
import { useWhatsAppStep } from './useWhatsAppStep';

export interface SaveFlowProps {
  visible: boolean;
  previewFrames: string[];
  previewFrameDurationMs: number;
  previewFrameDurationsMs?: number[];
  loadingPreview: boolean;
  isAnimated: boolean;
  /** An older sticker is edited as a picture: the old one stays beside the new version. */
  addsVersion: boolean;
  /** "Einmal" holds the last frame in the preview loop. */
  playback: Playback;
  packs: StickerPackInfo[];
  /** Where "speichern" puts the sticker, and the full pack in the way. */
  target: SaveTarget;
  suggestedPackId: string | null;
  ownPackId: string | null;
  savingInto: SavingInto | null;
  selectedEmoji: string;
  /** Emoji tags that fit the sticker's text. */
  suggestedEmojis: string[];
  saving: boolean;
  saveResult: CreateStickerResult | null;
  canDeleteOriginal: boolean;
  originalDeleted: boolean;
  replacing: boolean;
  onReplacing: (replacing: boolean) => void;
  onPickPack: (packId: string) => void;
  /** Creates a pack of the sticker's kind and selects it. */
  onCreatePack: (name: string) => void;
  onSelectEmoji: (emoji: string) => void;
  onSave: () => void | Promise<void>;
  /** "Ersetzen": the sticker takes the place of `fileName` in the full pack. */
  onReplace: (fileName: string) => void | Promise<void>;
  onCancelSave: () => void;
  onDeleteOriginal: () => void;
  onOpenWhatsApp: () => void;
  /** Resolves true once WhatsApp confirms the pack. */
  onActivatePack: (packId: string) => Promise<boolean>;
  onDoneHome: () => void;
  /** "Zum Pack". */
  onOpenPack: () => void;
  /** The way out to the pack page (useFlowExit). */
  exit: FlowExit;
  onAskHome: () => void;
}

export function SaveFlow({ onBack, ...p }: SaveFlowProps & { onBack: () => void }) {
  const { layout, fontScale, onLayout } = useFlowArea();
  const { target, saveResult, savingInto } = p;
  const fullPack = target.fullPack;
  const { step, showDetails, showDots } = useSaveFlow({
    saving: p.saving,
    finished: saveResult !== null,
    replacing: p.replacing && fullPack !== null,
  });
  const wa = useWhatsAppStep(saveResult, p.onActivatePack);
  const frameIdx = useFrameLoop(
    p.visible,
    p.previewFrames,
    p.previewFrameDurationMs,
    playsOnce(p.playback),
    p.previewFrameDurationsMs
  );

  const saved = step === 'saved';
  const low = saved || step === 'creating';
  const countBefore = savingInto?.countBefore ?? 0;
  const countAfter = Math.min(MAX_STICKERS_PER_PACK, countBefore + (savingInto?.replaces ? 0 : 1));
  const special = !savingInto?.replaces && (countAfter === 1 || countAfter === MAX_STICKERS_PER_PACK);
  const title = {
    choose: 'Wohin damit?',
    replace: 'Sticker ersetzen',
    creating: 'Wird erstellt …',
    saved: wa.state === 'added' ? 'Fertig' : 'Gespeichert',
  }[step];

  const { progress, flying } = p.exit;
  const cardTravel = layout?.low.height ?? 0;
  const cardOut = useAnimatedStyle(() => ({
    opacity: flying ? 1 : 1 - progress.get(),
    transform: [{ translateY: flying ? progress.get() * cardTravel : 0 }],
  }));
  // Gone early, so the title never crosses the buttons of the pack page.
  const fadeOut = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - progress.get() * 2) }));

  return (
    <View testID="save-flow" style={StyleSheet.absoluteFill} onLayout={onLayout}>
      {layout && (
        <>
          {showDots && <DotMatrix layout={layout} isAnimated={p.isAnimated} finished={saveResult !== null} />}
          <FlowSticker
            layout={layout}
            large={low}
            frames={p.previewFrames}
            activeFrameIdx={frameIdx}
            loading={p.loadingPreview}
            isAnimated={p.isAnimated}
            confetti={saved && special ? 1 : 0}
            exit={p.exit}
          />
          <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, cardOut]}>
          <FlowCard layout={layout} low={low}>
            {step === 'choose' && (
              <FlowPanel height={layout.tall.content}>
                <ChoosePanel
                  packs={p.packs.filter((pack) => pack.animated === p.isAnimated)}
                  target={target}
                  suggestedPackId={p.suggestedPackId}
                  ownPackId={p.ownPackId}
                  mosaic={packMosaic(layout.tall.content, fontScale)}
                  selectedEmoji={p.selectedEmoji}
                  suggestedEmojis={p.suggestedEmojis}
                  onPickPack={p.onPickPack}
                  onCreatePack={p.onCreatePack}
                  onSelectEmoji={p.onSelectEmoji}
                  onSave={p.onSave}
                />
              </FlowPanel>
            )}
            {step === 'replace' && fullPack && (
              <FlowPanel height={layout.tall.content}>
                <ReplacePanel
                  pack={fullPack}
                  height={layout.tall.content}
                  fontScale={fontScale}
                  onReplace={(fileName) => {
                    p.onReplacing(false);
                    p.onReplace(fileName);
                  }}
                />
              </FlowPanel>
            )}
            {low && (
              <FlowPanel height={layout.low.content}>
                <PackLine
                  pack={savingInto?.pack ?? null}
                  name={saveResult?.packName ?? savingInto?.name ?? ''}
                  countBefore={countBefore}
                  countAfter={countAfter}
                  saved={saved}
                />
                <View style={styles.actions}>
                  {saved && saveResult ? (
                    <SavedPanel
                      wa={wa.state}
                      isNewPack={saveResult.needsWhatsAppActivation}
                      onSendToWhatsApp={wa.send}
                      onHome={p.onDoneHome}
                      onOpenPack={p.onOpenPack}
                      onOpenWhatsApp={p.onOpenWhatsApp}
                    />
                  ) : (
                    <CreatingPanel isAnimated={p.isAnimated} showDetails={showDetails} onCancel={p.onCancelSave} />
                  )}
                </View>
              </FlowPanel>
            )}
          </FlowCard>
          </Animated.View>
          <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, fadeOut]}>
          {step === 'choose' && fullPack && (
            <FlowNotice
              key={fullPack.identifier}
              cardTop={layout.tall.top}
              text={`„${fullPack.name}“ ist voll, weiter in „${target.name}“`}
              action={{ label: 'Ersetzen', onPress: () => p.onReplacing(true) }}
            />
          )}
          {step === 'choose' && !fullPack && p.addsVersion && (
            <FlowNotice cardTop={layout.tall.top} text="Der alte Sticker bleibt, dieser kommt dazu." />
          )}
          {saved && p.canDeleteOriginal && (
            <OriginalPill top={layout.low.pillTop} deleted={p.originalDeleted} onDelete={p.onDeleteOriginal} />
          )}
          {saved && wa.state === 'declined' && (
            <FlowNotice cardTop={layout.low.top} text="WhatsApp hat das Pack nicht übernommen." />
          )}
          </Animated.View>
        </>
      )}
      <Animated.View style={fadeOut}>
        <PreviewHeader title={title} onBack={onBack} onHome={low ? undefined : p.onAskHome} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flex: 1, paddingTop: Space.md },
});
